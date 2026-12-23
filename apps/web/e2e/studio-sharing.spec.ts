// Slice 19: who can open a member's work, and editing a studio entry in place.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('Sharing lists who can open the work, what, and why, and offers no controls', async ({
  page,
}) => {
  await page.goto('/studio');
  await page
    .getByRole('navigation', { name: 'Creator Studio' })
    .getByRole('link', { name: 'Sharing' })
    .click();
  await expect(page).toHaveURL('/studio/sharing');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Creator Studio: Sharing' }),
  ).toBeVisible();
  await expect(page.getByRole('note').first()).toContainText('This is not your studio');
  await expect(page.getByText(/This is a draft on this device/)).toHaveCount(0);
  await expect(page.getByText(/can open your work right now\./)).toBeVisible();

  const waiting = page.getByRole('region', { name: /Requests waiting for you \(1\)/ });
  await expect(waiting).toContainText('Northlight Pictures');
  await expect(waiting).toContainText('Salt Road');
  const active = page.getByRole('list', { name: /Who can open your work now/ });
  await expect(active.getByText(/^Can open: /).first()).toBeVisible();
  await expect(page.getByRole('list', { name: /Access that has ended/ })).toContainText(
    'You withdrew the application.',
  );
  await expect(page.getByRole('main').getByRole('button')).toHaveCount(0);

  await active.getByRole('link', { name: 'See the application' }).first().click();
  await expect(page).toHaveURL(/\/applications\/app-/);
  await expect(page.getByRole('region', { name: 'Your receipt' })).toBeVisible();
});

test('a studio entry can be edited in place and keeps its edit across a reload', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/studio/works');
  await page.getByLabel('Title').fill('Night Ferry');
  await page.getByRole('checkbox', { name: /I wrote or made this work/ }).check();
  await page.getByRole('button', { name: 'Add work' }).click();
  await expect(page.getByRole('status')).toHaveText('Night Ferry added as Only me.');

  await page.getByRole('button', { name: 'Edit Night Ferry' }).click();
  await expect(page.getByRole('heading', { name: 'Edit Night Ferry' })).toBeVisible();
  await page.getByLabel('Title').fill('Night Ferry, second draft');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Confirm that this work is yours to share.' }),
  ).toBeVisible();
  await page.getByRole('checkbox', { name: /I wrote or made this work/ }).check();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toHaveText('Night Ferry, second draft updated.');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Edit Night Ferry, second draft' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit Night Ferry', exact: true })).toHaveCount(0);
  expect(writes).toEqual([]);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`Sharing and the editor in edit mode pass the accessibility scan in ${scheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/studio/sharing');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await page.goto('/studio/portfolio');
    await page.getByLabel('Title').fill('Showreel');
    await page.getByLabel('What it shows').fill('Two scenes from a short drama');
    await page.getByRole('checkbox', { name: /I made this/ }).check();
    await page.getByRole('button', { name: 'Add item' }).click();
    await page.getByRole('button', { name: 'Edit Showreel' }).click();
    await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });
}

test('at 320px wide Sharing does not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/studio/sharing');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
