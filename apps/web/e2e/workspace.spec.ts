import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const main = (page: Page) => page.getByRole('main');

test('Profile leads to the organization workspaces of a fictional person', async ({ page }) => {
  await page.goto('/profile');
  await page.getByRole('link', { name: 'Organization workspaces' }).click();
  await expect(page).toHaveURL('/workspace');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Organization workspaces');
  await expect(main(page).getByRole('note')).toContainText('nothing can be created, published');
  const rows = page.getByRole('list', { name: 'Your organizations' });
  await expect(rows.getByRole('link', { name: 'Harbor Lane Casting' })).toBeVisible();
  await expect(rows.getByRole('link', { name: 'Asante Films' })).toBeVisible();
  await expect(main(page).locator('button, input, textarea, select')).toHaveCount(0);
});

test('an admin seat sees the dashboard, listings, verification and team, and sends nothing', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/workspace');
  await page.getByRole('link', { name: 'Harbor Lane Casting' }).click();
  await expect(page).toHaveURL('/workspace/org-harbor-lane');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Harbor Lane Casting');
  await expect(page).toHaveTitle(/Harbor Lane Casting/);
  await expect(main(page).getByText('Your seat: Admin')).toBeVisible();
  await expect(main(page).getByText('Not shown to your seat')).toHaveCount(0);

  const sections = page.getByRole('navigation', { name: 'Workspace sections' });
  await sections.getByRole('link', { name: 'Listings' }).click();
  await expect(page).toHaveURL('/workspace/org-harbor-lane/listings');
  const listings = page.getByRole('list', { name: 'Listings' });
  await expect(listings.getByText('With the agency for approval').first()).toBeVisible();
  await expect(listings.getByText(/applicants · \d+ to review/).first()).toBeVisible();

  await sections.getByRole('link', { name: 'Verification' }).click();
  await expect(page.getByRole('heading', { name: 'Verification with the agency' })).toBeVisible();

  await sections.getByRole('link', { name: 'Team and seats' }).click();
  await expect(page.getByText('Maya Collins (you)')).toBeVisible();
  await expect(page.getByText(/5 of 5 seats in use/)).toBeVisible();

  await expect(main(page).locator('button, input, textarea, select')).toHaveCount(0);
  expect(sent).toEqual([]);
});

test('the reviewer viewpoint is prepared by the server: hidden parts never reach the page', async ({
  page,
}) => {
  await page.goto('/workspace/org-harbor-lane/team');
  await page
    .getByRole('navigation', { name: 'Demonstration viewpoint' })
    .getByRole('link', { name: 'Reviewer' })
    .click();
  await expect(page).toHaveURL('/workspace/org-harbor-lane/team?as=reviewer');
  await expect(
    page.getByRole('heading', { name: 'Your seat cannot see the team and its seats' }),
  ).toBeVisible();
  // Not hidden with styles: what the server sends for this address has no seat holders in it.
  const raw = await (await page.request.get('/workspace/org-harbor-lane/team?as=reviewer')).text();
  expect(raw.includes('Ruth Adeyemi')).toBe(false);
  expect(raw.includes('seat-invite')).toBe(false);
  const sections = page.getByRole('navigation', { name: 'Workspace sections' });
  await expect(sections.getByRole('link')).toHaveCount(3);
  await expect(page.getByText('A demonstration aid, not access control')).toBeVisible();

  await page.getByRole('link', { name: 'Back to the dashboard' }).click();
  await expect(page).toHaveURL('/workspace/org-harbor-lane?as=reviewer');

  // An unknown viewpoint falls back to the real seat instead of failing.
  await page.goto('/workspace/org-harbor-lane/team?as=superuser');
  await expect(page.getByText('Maya Collins (you)')).toBeVisible();
});

test('an unverified organization where the person holds a reviewer seat', async ({ page }) => {
  await page.goto('/workspace/org-asante-films');
  await expect(main(page).getByText('Your seat: Reviewer')).toBeVisible();
  await expect(main(page).getByText('Not verified', { exact: true })).toBeVisible();
  await expect(page.getByText('This organization is not verified yet.')).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Demonstration viewpoint' })
    .getByRole('link', { name: 'Owner' })
    .click();
  await page
    .getByRole('navigation', { name: 'Workspace sections' })
    .getByRole('link', { name: 'Listings' })
    .click();
  await expect(page).toHaveURL('/workspace/org-asante-films/listings?as=owner');
  await expect(
    page.getByText('Cannot be sent for approval until the organization is verified.'),
  ).toBeVisible();
});

test('organizations without a seat, unknown ones and unknown sections are all "not found"', async ({
  page,
}) => {
  for (const path of [
    '/workspace/org-northlight',
    '/workspace/org-does-not-exist',
    '/workspace/org-harbor-lane/billing',
    '/workspace/org-harbor-lane/dashboard',
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`workspace pages pass the accessibility scan in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const path of [
      '/workspace',
      '/workspace/org-harbor-lane',
      '/workspace/org-harbor-lane/listings',
      '/workspace/org-harbor-lane/verification',
      '/workspace/org-harbor-lane/team',
      '/workspace/org-harbor-lane/team?as=reviewer',
      '/workspace/org-asante-films/profile',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('workspace pages fit a 320px-wide phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of [
    '/workspace',
    '/workspace/org-harbor-lane',
    '/workspace/org-harbor-lane/listings',
    '/workspace/org-harbor-lane/team',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
