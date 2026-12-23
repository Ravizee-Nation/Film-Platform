// Slice 25: appeals, partner status and the staff sign-in description.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function viewAs(page: Page, role: string) {
  await page.goto('/');
  await page.getByLabel('View as').selectOption({ label: role });
  await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'POST'),
    page.getByRole('button', { name: 'Switch' }).click(),
  ]);
  await expect(page).toHaveURL('/');
  await expect(page.getByLabel('View as').locator('option:checked')).toHaveText(role);
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'Admin' });
const reason = () => `Reviewed again against the record (check ${Date.now()}).`;

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('without a staff identity the queues show nothing and point to the sign-in description', async ({
  page,
}) => {
  for (const path of ['/appeals', '/partner-status']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Staff sign-in required' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
  }
  await page.getByRole('link', { name: 'How staff sign-in will work' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Staff sign-in' })).toBeVisible();
  await expect(page.getByRole('note')).toContainText('cannot sign anyone in');
  await expect(page.locator('main input, main form, main button')).toHaveCount(0);
});

test('the staff member who made a decision cannot decide its appeal; another can', async ({
  page,
}) => {
  // The preview moderator made the decision behind the longest-waiting appeal.
  await viewAs(page, 'Moderator');
  await nav(page).getByRole('link', { name: 'Appeals' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Appeals' })).toBeVisible();
  const title = 'Harbor Lane Casting: listing rejected';
  const card = page.getByRole('article', { name: title });
  await expect(card).toContainText('Mei Tanaka, moderator');
  await card.getByRole('radio', { name: 'The original decision stands' }).check();
  await card.getByLabel(/Reason \(required/).fill(reason());
  await card.getByRole('button', { name: 'Record decision' }).click();
  await expect(card.getByRole('alert')).toContainText('someone else must decide this appeal');
  await expect(card.getByRole('button', { name: 'Record decision' })).toBeVisible();

  await viewAs(page, 'Administrator');
  await nav(page).getByRole('link', { name: 'Appeals' }).click();
  const why = reason();
  const again = page.getByRole('article', { name: title });
  await again.getByRole('radio', { name: 'Reverse the original decision' }).check();
  await again.getByLabel(/Reason \(required/).fill(why);
  await again.getByRole('button', { name: 'Record decision' }).click();
  await expect(page.getByRole('article', { name: title }).getByRole('status')).toContainText(
    'audit log',
  );
  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  await expect(page.getByRole('row').filter({ hasText: why })).toContainText('appeal.decide');
  // The refused attempt is on the record too.
  await expect(
    page.getByRole('row').filter({ hasText: 'appeal.decide' }).filter({ hasText: 'Mei Tanaka' }),
  ).toContainText(/denied/i);
});

test('a verification officer works partner status; a moderator cannot see it', async ({ page }) => {
  await viewAs(page, 'Verification officer');
  await nav(page).getByRole('link', { name: 'Partner status' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Partner status' })).toBeVisible();
  await expect(page.getByText(/permits no transaction on the platform/)).toBeVisible();
  await expect(nav(page).getByRole('link', { name: 'Appeals' })).toHaveCount(0);
  const card = page.getByRole('article', { name: 'Elias Brandt' });
  const why = reason();
  await card.getByRole('radio', { name: 'Ask for more information' }).check();
  await card.getByLabel(/Reason \(required/).fill(why);
  await card.getByRole('button', { name: 'Record decision' }).click();
  await expect(
    page.getByRole('article', { name: 'Elias Brandt' }).getByRole('status'),
  ).toContainText('audit log');

  await viewAs(page, 'Moderator');
  await expect(nav(page).getByRole('link', { name: 'Partner status' })).toHaveCount(0);
  await page.goto('/partner-status');
  await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the new admin pages pass the accessibility scan in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await viewAs(page, 'Agency owner');
    for (const path of ['/appeals', '/partner-status', '/staff-sign-in']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('the new admin pages fit a tablet without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await viewAs(page, 'Agency owner');
  for (const path of ['/appeals', '/partner-status', '/staff-sign-in']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      768,
    );
  }
});
