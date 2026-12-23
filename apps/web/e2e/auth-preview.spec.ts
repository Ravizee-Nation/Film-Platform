// Slice 22: the descriptive sign-in walkthrough. It must never collect anything.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('registration is walked through step by step with nothing to type or press', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/sign-up');
  await page.getByRole('link', { name: 'See each screen, step by step' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Creating an account: how it will work',
  );
  for (const title of [
    'Create an account',
    'Age and terms',
    'Check your email',
    'Set your password',
  ]) {
    await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible();
    await expect(
      page.locator('main input, main form, main button, main textarea, main select'),
    ).toHaveCount(0);
    if (title !== 'Set your password') await page.getByRole('link', { name: 'Next step' }).click();
  }
  await expect(page).toHaveURL('/sign-up/preview?step=4');
  await page.getByRole('link', { name: 'See signing in and recovering access' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Sign in' })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Steps' })
    .getByRole('link', { name: /Apple or Google/ })
    .click();
  await expect(
    page.getByText(/Not verified\. The Apple and Google tests have not been run/),
  ).toBeVisible();
  expect(writes).toEqual([]);
});

test('an out-of-range or unreadable step falls back safely', async ({ page }) => {
  await page.goto('/sign-in/preview?step=99');
  await expect(page.getByText('Step 5 of 5')).toBeVisible();
  await page.goto('/sign-in/preview?step=%3Cscript%3E');
  await expect(page.getByText('Step 1 of 5')).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the walkthrough passes the accessibility scan in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of [
      '/sign-up/preview?step=2',
      '/sign-in/preview?step=2',
      '/sign-in/preview?step=5',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('at 320px wide the walkthrough does not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/sign-up/preview?step=2', '/sign-in/preview?step=2']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});
