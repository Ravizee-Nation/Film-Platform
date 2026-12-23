// Slice 24: the investor and project-partnership demonstration. Read-only by design.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const pages = [
  '/investor',
  '/investor/apply',
  '/investor/projects/proj-crossing',
  '/investor/projects/proj-two-chairs',
  '/studio/pitch-requests',
];

test('every investor page states it is not an offer, and has nothing to press or type', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  for (const path of pages) {
    await page.goto(path);
    await expect(page.getByRole('note').first(), path).toContainText('nothing here is an offer');
    await expect(
      page.locator('main button, main input, main form, main select, main textarea'),
      path,
    ).toHaveCount(0);
    // No amounts anywhere on the page.
    expect(await page.getByRole('main').innerText(), path).not.toMatch(/[$£€]\s?\d|\d\s?%/);
  }
  expect(writes).toEqual([]);
});

test('a partner goes from the list to a project; the room shows only where access is granted', async ({
  page,
}) => {
  await page.goto('/profile');
  await page.getByRole('link', { name: 'Project partnerships' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Project partnerships' })).toBeVisible();
  const list = page.getByRole('list', { name: 'Projects open to partners' });
  await expect(list.getByRole('listitem').filter({ hasText: 'The Crossing' })).toContainText(
    'Access granted until',
  );
  await list.getByRole('link', { name: 'The Crossing' }).click();
  await expect(page.getByRole('list', { name: 'Documents' })).toContainText('Pilot script');
  await expect(page.getByRole('list', { name: 'Documents' }).getByRole('link')).toHaveCount(0);
  await expect(page.getByText(/^View only\./)).toBeVisible();

  await page.goto('/investor/projects/proj-two-chairs');
  await expect(page.getByRole('list', { name: 'Documents' })).toHaveCount(0);
  await expect(
    page.getByText(/You cannot see which documents it holds, or how many/),
  ).toBeVisible();
  expect(await page.content()).not.toContain('Short film pitch deck');
});

test('a project not opened to partners is not found', async ({ page }) => {
  const response = await page.goto('/investor/projects/proj-gold-thread');
  expect(response?.status()).toBe(404);
});

test('the owner sees who asked to read the pitch, reached from Creator Studio', async ({
  page,
}) => {
  await page.goto('/studio/sharing');
  await page.getByRole('link', { name: 'Requests to read a pitch' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Pitch requests' })).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Waiting for your answer' }).getByRole('listitem'),
  ).toHaveCount(1);
  await expect(page.getByText(/Granting access is not an agreement/)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the investor pages pass the accessibility scan in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of pages) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('at 320px wide the investor pages do not scroll sideways', async ({ page }) => {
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
