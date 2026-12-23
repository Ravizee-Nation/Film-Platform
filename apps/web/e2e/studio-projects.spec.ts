// Slice 20: the Creator Studio project editor.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function addProject(page: Page) {
  await page.goto('/studio/projects');
  await page.getByLabel('Title').fill('Night Ferry');
  await page.getByLabel('Logline').fill('A ferry crew works the last winter of a route.');
  await page.getByLabel('Name', { exact: true }).fill('Lena Park');
  await page.getByLabel('Role on the project').fill('Writer');
  await page.getByRole('button', { name: 'Add person' }).click();
  await page.getByLabel('Material name').fill('Pilot script');
  await page.getByRole('button', { name: 'Add material' }).click();
  await page.getByRole('checkbox', { name: /This is my project/ }).check();
  await page.getByRole('button', { name: 'Add project' }).click();
}

test('a project is added privately, survives a reload, can be edited, and sends nothing', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/studio');
  await page
    .getByRole('navigation', { name: 'Creator Studio' })
    .getByRole('link', { name: 'Projects' })
    .click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Creator Studio: Projects' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Add project' }).click();
  await expect(page.locator('.error-summary')).toContainText('3 things need attention');

  await addProject(page);
  await expect(page.getByRole('status')).toHaveText('Night Ferry added. Visible to: Only me.');
  await page.reload();
  const list = page.getByRole('region', { name: 'Your projects' });
  await expect(list).toContainText('Night Ferry');
  await expect(list).toContainText('Only me · 0 of 1 material named on the page');

  await page.getByRole('button', { name: 'Edit Night Ferry' }).click();
  await expect(page.getByRole('list', { name: 'People on the project' })).toContainText(
    'Lena Park · Writer',
  );
  await page.getByLabel('Who can see Pilot script').selectOption('on_request');
  await page.getByLabel('Who can see the project').selectOption('public');
  await page.getByRole('checkbox', { name: /This is my project/ }).check();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toHaveText('Night Ferry updated.');
  await expect(list).toContainText('Public · 1 of 1 material named on the page');
  expect(writes).toEqual([]);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the project editor passes the accessibility scan in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/studio/projects');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await page.getByRole('button', { name: 'Add project' }).click();
    await expect(page.locator('.error-summary')).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await addProject(page);
    await page.getByRole('button', { name: 'Edit Night Ferry' }).click();
    await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });
}

test('at 320px wide the project editor does not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await addProject(page);
  await page.getByRole('button', { name: 'Edit Night Ferry' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
