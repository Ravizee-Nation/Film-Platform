import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

/** Preview mode: pick the staff role to view the admin app as. */
async function viewAs(page: Page, role: string) {
  await page.goto('/');
  await page.getByLabel('View as').selectOption({ label: role });
  // Wait for the role change itself: the address is already "/" before it completes.
  await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'POST'),
    page.getByRole('button', { name: 'Switch' }).click(),
  ]);
  await expect(page).toHaveURL('/');
  await expect(page.getByLabel('View as').locator('option:checked')).toHaveText(role);
}

test('without a staff identity nothing is shown and there is no navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Staff sign-in required' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Admin' })).toHaveCount(0);
  await page.goto('/verification');
  await expect(page.getByRole('heading', { name: 'Staff sign-in required' })).toBeVisible();
  await page.goto('/audit');
  await expect(page.getByRole('heading', { name: 'Staff sign-in required' })).toBeVisible();
});

test('the preview bar says plainly that this is not secured', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Preview mode' })).toContainText(
    'Staff sign-in is not built yet, so this is not secured',
  );
});

test('responses carry no-frame, no-index and no-store headers', async ({ request }) => {
  const response = await request.get('/');
  expect(response.headers()['x-frame-options']).toBe('DENY');
  expect(response.headers()['x-robots-tag']).toContain('noindex');
  expect(response.headers()['cache-control']).toContain('no-store');
});

test('a verification officer sees only their modules and queues', async ({ page }) => {
  await viewAs(page, 'Verification officer');
  const nav = page.getByRole('navigation', { name: 'Admin' });
  await expect(nav.getByRole('link')).toHaveText([
    'Overview',
    'Verification',
    'Seats and subscriptions',
    'Partner status',
    'Listing approvals',
    'Security and audit',
  ]);
  await expect(page.getByRole('rowheader')).toHaveText([
    'Organizations awaiting verification',
    'Listings awaiting approval',
    'Partner status requests',
  ]);
  await expect(
    page.getByRole('row', { name: /Organizations awaiting verification/ }),
  ).toContainText('Over target');
});

test('a decision needs a reason, is confirmed, and appears in the audit log', async ({ page }) => {
  await viewAs(page, 'Verification officer');
  await page
    .getByRole('navigation', { name: 'Admin' })
    .getByRole('link', { name: 'Verification' })
    .click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Organization verification' }),
  ).toBeVisible();

  const pending = page
    .getByRole('article')
    .filter({ has: page.getByRole('button', { name: 'Record decision' }) });
  const card = pending.first();
  const name = (await card.getByRole('heading', { level: 2 }).textContent())!;

  // The browser blocks an empty reason; the server would refuse it too.
  await card.getByRole('radio', { name: 'Approve' }).check();
  await card.getByRole('button', { name: 'Record decision' }).click();
  await expect(card.getByLabel(/Reason \(required/)).toBeFocused();

  // The audit log is permanent, so each run uses a reason it can find again.
  const reason = `Company record and domain verified for ${name} (check ${Date.now()}).`;
  await card.getByLabel(/Reason \(required/).fill(reason);
  await card.getByRole('button', { name: 'Record decision' }).click();
  const decided = page.getByRole('article', { name });
  await expect(decided.getByRole('status')).toContainText(`${name} approved`);
  await expect(decided.getByText(/Approved by Theo Lindqvist/)).toBeVisible();
  await expect(decided.getByRole('button', { name: 'Record decision' })).toHaveCount(0);

  await page
    .getByRole('navigation', { name: 'Admin' })
    .getByRole('link', { name: 'Security and audit' })
    .click();
  await expect(page.getByRole('note')).toContainText('your own records only');
  const row = page.getByRole('row').filter({ hasText: reason });
  await expect(row).toContainText('verification.decide');
  await expect(row).toContainText(name);
  await expect(row).toContainText('Allowed');
});

test('a role without permission is refused by the server, and the owner sees the attempt', async ({
  page,
}) => {
  await viewAs(page, 'Analyst');
  await expect(page.getByRole('navigation', { name: 'Admin' }).getByRole('link')).toHaveText([
    'Overview',
    'Insights',
    'System health',
  ]);
  await page.goto('/verification');
  await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
  await page.goto('/audit');
  await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
  await page.goto('/staff');
  await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();

  await viewAs(page, 'Agency owner');
  await page.goto('/audit');
  await expect(page.getByRole('note')).toContainText('every staff member');
  const denied = page
    .getByRole('row')
    .filter({ hasText: 'access.denied' })
    .filter({ hasText: 'Analyst' })
    .filter({ hasText: 'GET /admin/v1/verification-cases' });
  await expect(denied.first()).toContainText('organizations.verify');
  await expect(denied.first()).toContainText('Denied');
});

test('the owner sees all eighteen modules, each with a working screen', async ({ page }) => {
  await viewAs(page, 'Agency owner');
  const links = page.getByRole('navigation', { name: 'Admin' }).getByRole('link');
  await expect(links).toHaveCount(18);
  await expect(page.getByRole('navigation', { name: 'Admin' })).not.toContainText('Planned');
  for (const href of await links.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('href')!),
  )) {
    await page.goto(href);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Planned: not built yet' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Restricted access' })).toHaveCount(0);
  }
  const missing = await page.goto('/no-such-module');
  expect(missing!.status()).toBe(404);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`admin screens pass WCAG 2.2 AA (${colorScheme} mode)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    await expectNoAccessibilityViolations(page);
    await viewAs(page, 'Agency owner');
    for (const path of [
      '/',
      '/verification',
      '/listings',
      '/reports',
      '/submissions',
      '/people',
      '/people/mem-amara',
      '/people?q=nobody-here',
      '/audit',
      '/seats',
      '/seats/org-harbor-lane',
      '/rights',
      '/profiles',
      '/support',
      '/announcements',
      '/insights',
      '/system',
      '/staff',
      '/settings',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
    await viewAs(page, 'Analyst');
    for (const path of [
      '/verification',
      '/listings',
      '/reports',
      '/people',
      '/submissions',
      '/seats',
      '/rights',
    ]) {
      await page.goto(path);
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('usable at tablet width without horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await viewAs(page, 'Agency owner');
  for (const path of [
    '/',
    '/verification',
    '/listings',
    '/reports',
    '/submissions',
    '/people',
    '/people/mem-amara',
    '/seats',
    '/seats/org-harbor-lane',
    '/rights',
    '/profiles',
    '/announcements',
    '/insights',
    '/staff',
    '/settings',
    '/audit',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      768,
    );
  }
});
