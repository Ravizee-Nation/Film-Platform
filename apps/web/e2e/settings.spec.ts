// Slice 21: account and settings, and the policies page.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const pages = [
  '/settings',
  '/settings/account',
  '/settings/privacy',
  '/settings/data',
  '/settings/help',
  '/policies',
];

test('settings are reached from the profile, and the account page is a labelled sample with no controls', async ({
  page,
}) => {
  await page.goto('/profile');
  await page.getByRole('link', { name: 'All settings' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await page.getByRole('link', { name: 'Account and security' }).first().click();
  await expect(page.getByRole('note').first()).toContainText('This is not your account');
  await expect(page.getByText('l•••@example.test · Confirmed')).toBeVisible();
  const main = page.getByRole('main');
  await expect(main.getByRole('button')).toHaveCount(0);
  await expect(main.getByRole('textbox')).toHaveCount(0);
});

test('privacy choices are kept in the browser, listed under Your data, cleared on request, and never sent', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/settings/privacy');
  await expect(page.getByRole('radio', { name: /^Members only/ })).toBeChecked();
  await page
    .getByRole('group', { name: 'Who can find your profile' })
    .getByRole('radio', { name: /^Nobody/ })
    .check();
  await expect(page.getByRole('status')).toHaveText('Saved on this device.');
  await page.reload();
  await expect(page.getByText(/^Your profile is left out of search, and/)).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('link', { name: 'Your data' })
    .click();
  const held = page.getByRole('list', { name: 'Kept in this browser' });
  await expect(held).toContainText('Privacy choices');
  await page.getByRole('button', { name: 'Clear everything on this device' }).click();
  await page.getByRole('button', { name: 'Yes, clear everything' }).click();
  await expect(page.getByText('Nothing is kept in this browser.')).toBeVisible();
  expect(await page.evaluate(() => window.localStorage.length)).toBe(0);

  await page.goto('/settings/privacy');
  await expect(page.getByRole('radio', { name: /^Members only/ })).toBeChecked();
  expect(writes).toEqual([]);
});

test('the policies page is linked from every page and says nothing has been written or agreed', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Policies' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Policies' })).toBeVisible();
  await expect(page.getByRole('note')).toContainText(
    'they are not legal terms and nobody has agreed to them',
  );
  const list = page.getByRole('list', { name: 'Planned policies' });
  await expect(list.getByRole('listitem')).toHaveCount(6);
  await expect(list.getByText('Not yet written')).toHaveCount(6);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`settings and policies pass the accessibility scan in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of pages) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('at 320px wide settings and policies do not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of pages) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});
