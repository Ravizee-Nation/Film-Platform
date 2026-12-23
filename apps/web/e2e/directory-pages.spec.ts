// Slice 18: public project and organization pages, and the links that reach them.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('a project opens from Discover, and leads to its owner and its open listing', async ({
  page,
}) => {
  await page.goto('/discover?type=projects');
  await page.getByRole('link', { name: 'Salt Road', exact: true }).click();
  await expect(page).toHaveURL('/projects/proj-salt-road');
  await expect(page).toHaveTitle(/Salt Road/);
  await expect(page.getByRole('note').first()).toContainText('Demonstration project');
  const materials = page.getByRole('region', { name: 'Materials' });
  await expect(materials).toContainText('2 of 3 materials are shared on request.');
  await expect(materials.getByRole('link')).toHaveCount(0);
  await expect(page.getByRole('button')).toHaveCount(0);

  await page
    .getByRole('region', { name: 'Open opportunities on this project' })
    .getByRole('link')
    .click();
  await expect(page).toHaveURL('/opportunities/opp-salt-road-mara');
  await page.getByRole('link', { name: 'Harbor Lane Casting', exact: true }).click();
  await expect(page).toHaveURL('/organizations/org-harbor-lane');
});

test('an organization opens from Discover with its verification, listings and projects', async ({
  page,
}) => {
  await page.goto('/discover?type=organizations');
  await page.getByRole('link', { name: 'Northlight Pictures', exact: true }).click();
  await expect(page).toHaveURL('/organizations/org-northlight');
  await expect(page.getByRole('heading', { level: 1, name: 'Northlight Pictures' })).toBeVisible();
  await expect(page.getByText('✓ Verified partner')).toBeVisible();
  const open = page.getByRole('region', { name: 'Open opportunities' });
  expect(await open.getByRole('link').count()).toBeGreaterThan(0);
  await page
    .getByRole('region', { name: 'Projects' })
    .getByRole('link', { name: 'Paper Lanterns' })
    .click();
  await expect(page).toHaveURL('/projects/proj-paper-lanterns');
  await expect(page.getByText('No materials have been added.')).toBeVisible();
});

test('an unverified organization says so, and the platform operator is not marked fictional', async ({
  page,
}) => {
  await page.goto('/organizations/org-asante-films');
  await expect(page.getByText('Not yet verified')).toBeVisible();
  await expect(page.getByText(/can only ask for collaborators/)).toBeVisible();
  await page.goto('/organizations/org-ravizee');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Ravizee Nation Agency' }),
  ).toBeVisible();
  await expect(page.getByText(/Demonstration organization/)).toHaveCount(0);
});

test('a feed post about a project opens that project', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'View project' }).first().click();
  await expect(page).toHaveURL(/\/projects\/proj-/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('unknown projects and organizations are proper not-found pages', async ({ page }) => {
  expect((await page.goto('/projects/proj-nope'))?.status()).toBe(404);
  expect((await page.goto('/organizations/org-nope'))?.status()).toBe(404);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`project and organization pages pass the accessibility scan in ${scheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of [
      '/projects/proj-salt-road',
      '/projects/proj-paper-lanterns',
      '/organizations/org-northlight',
      '/organizations/org-asante-films',
      '/discover?type=projects',
      '/discover?type=organizations',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('at 320px wide nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/projects/proj-salt-road', '/organizations/org-northlight']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  }
});
