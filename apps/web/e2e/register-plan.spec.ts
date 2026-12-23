// Slice 23: registering an organization, and the owner-only plan and sign-in section.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function fill(page: Page) {
  await page.getByLabel('Organization name').fill('Tideline Pictures');
  await page.getByLabel('City').fill('Bristol');
  await page
    .getByLabel('What the organization does')
    .fill('An independent company making short documentaries.');
  await page.getByLabel('Your role there').fill('Producer');
  await page.getByRole('checkbox', { name: /I am authorized/ }).check();
}

test('an organization draft is checked, kept in the browser and never sent', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/workspace');
  await page.getByRole('link', { name: 'Register an organization' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Register an organization' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Check my draft' }).click();
  await expect(page.locator('.error-summary')).toContainText('5 things need attention');
  await fill(page);
  await page.getByRole('button', { name: 'Check my draft' }).click();
  await expect(page.getByRole('status')).toContainText('Nothing was sent.');
  await page.reload();
  await expect(page.getByLabel('Organization name')).toHaveValue('Tideline Pictures');
  await page.goto('/settings/data');
  await expect(page.getByRole('list', { name: 'Kept in this browser' })).toContainText(
    'A draft organization registration',
  );
  expect(writes).toEqual([]);
});

test('the plan and sign-in section is for the Owner seat only and has nothing to change', async ({
  page,
}) => {
  await page.goto('/workspace/org-harbor-lane/plan?as=owner');
  await expect(page.getByRole('heading', { level: 2, name: 'Plan and invoices' })).toBeVisible();
  await expect(page.getByText('None. No plans or prices have been set.')).toBeVisible();
  await expect(page.getByText('Off. Not available yet.')).toBeVisible();
  const main = page.getByRole('main');
  await expect(main.getByRole('button')).toHaveCount(0);
  await expect(main.getByRole('textbox')).toHaveCount(0);
  await expectNoAccessibilityViolations(page);

  await page.goto('/workspace/org-harbor-lane/plan?as=recruiter');
  await expect(page.getByText('Only the Owner seat can see this')).toBeVisible();
  await expect(page.getByText('Plan and invoices')).toHaveCount(0);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`registration passes the accessibility scan in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/workspace/register');
    await expectNoAccessibilityViolations(page);
    await page.getByRole('button', { name: 'Check my draft' }).click();
    await expect(page.locator('.error-summary')).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await fill(page);
    await page.getByRole('button', { name: 'Check my draft' }).click();
    await expect(page.getByRole('status')).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });
}

test('at 320px wide registration and the plan do not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/workspace/register', '/workspace/org-harbor-lane/plan?as=owner']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});
