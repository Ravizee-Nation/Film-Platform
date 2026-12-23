// Slice 26: saved searches (this browser only) and connections (sample only).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('a search is saved in the browser, survives a reload, runs again and can be removed', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/discover?type=organizations');
  await expect(page.getByRole('link', { name: 'Saved searches (0)' })).toBeVisible();
  await page.getByRole('button', { name: 'Save this search' }).click();
  await expect(page.getByTestId('save-search-message')).toContainText('in this browser');
  await expect(page.getByRole('button', { name: 'Search saved' })).toBeDisabled();

  await page.reload();
  await page.getByRole('link', { name: 'Saved searches (1)' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Saved searches' })).toBeVisible();
  await expect(page.getByRole('note')).toContainText('kept in this browser only');
  await page.getByRole('link', { name: 'All organizations' }).click();
  await expect(page).toHaveURL(/\/discover\?type=organizations$/);
  await expect(page.getByRole('button', { name: 'Organizations' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  // It is listed under Your data, like everything else kept in the browser.
  await page.goto('/settings/data');
  await expect(page.getByText('Saved Discover searches')).toBeVisible();

  await page.goto('/discover/saved');
  await page.getByRole('button', { name: /Remove saved search/ }).click();
  await expect(page.getByText('No saved searches')).toBeVisible();
  expect(writes).toEqual([]);
});

test('the default search offers nothing to save', async ({ page }) => {
  await page.goto('/discover');
  await expect(page.getByRole('link', { name: /Saved searches/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save this search' })).toHaveCount(0);
});

test('connections are read-only, reached from Profile, and every name opens a profile', async ({
  page,
}) => {
  await page.goto('/profile');
  await page.getByRole('link', { name: 'Connections' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Connections' })).toBeVisible();
  await expect(page.getByRole('note')).toContainText('not yours');
  await expect(page.locator('main button, main input, main form')).toHaveCount(0);
  await expect(page.getByText(/Followers are shown as a number, not a list/)).toBeVisible();
  await page
    .getByRole('list', { name: 'Connections' })
    .getByRole('link', { name: 'Kofi Asante' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Kofi Asante' })).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`saved searches and connections pass the accessibility scan in ${scheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/discover?type=projects');
    await page.getByRole('button', { name: 'Save this search' }).click();
    await expectNoAccessibilityViolations(page);
    for (const path of ['/discover/saved', '/profile/connections']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('at 320px wide the new pages do not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/discover?type=projects');
  await page.getByRole('button', { name: 'Save this search' }).click();
  for (const path of ['/discover?type=projects', '/discover/saved', '/profile/connections']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});
