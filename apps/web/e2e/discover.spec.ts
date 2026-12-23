import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('Discover lists people from the API with a count, and shows more on request', async ({
  page,
}) => {
  await page.goto('/discover');
  await expect(page.getByRole('status')).toHaveText('All people: 16 results');
  await expect(page.getByRole('article')).toHaveCount(9);
  await page.getByRole('button', { name: 'Show more (7 left)' }).click();
  await expect(page.getByRole('article')).toHaveCount(16);
  await expect(page.getByRole('button', { name: /Show more/ })).toHaveCount(0);
});

test('searching and filtering update the results and the address, which can be reloaded', async ({
  page,
}) => {
  await page.goto('/discover');
  await page.getByRole('searchbox').fill('voice artist');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('article', { name: /Amara Okafor/ })).toBeVisible();
  await expect(page).toHaveURL('/discover?q=voice+artist');

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByLabel('Discipline', { exact: true }).selectOption('music');
  await page.getByLabel('Location').selectOption('Leeds');
  await page.getByLabel('Available now').check();
  await expect(page.getByRole('status')).toHaveText(
    'People: Music, in Leeds, available now: 2 results',
  );
  await expect(page).toHaveURL('/discover?group=music&location=Leeds&available=true');

  await page.reload();
  await expect(page.getByRole('status')).toHaveText(
    'People: Music, in Leeds, available now: 2 results',
  );
  await expect(page.getByLabel('Discipline', { exact: true })).toHaveValue('music');
  await expect(page.getByLabel('Available now')).toBeChecked();
});

test('projects and organizations have their own results', async ({ page }) => {
  await page.goto('/discover');
  await page.getByRole('button', { name: 'Projects' }).click();
  await expect(page.getByRole('article', { name: 'Salt Road' })).toBeVisible();
  await expect(page.getByLabel('Discipline', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Organizations' }).click();
  await expect(page.getByRole('article', { name: /Harbor Lane Casting/ })).toContainText(
    'Verified partner',
  );
  await expect(page).toHaveURL('/discover?type=organizations');
});

test('a search with no matches explains itself', async ({ page }) => {
  await page.goto('/discover?q=zzzz');
  await expect(page.getByRole('heading', { name: 'No matches' })).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveValue('zzzz');
});

test('an invalid address falls back to the default search instead of failing', async ({ page }) => {
  await page.goto('/discover?type=pets&group=sports');
  await expect(page.getByRole('status')).toHaveText('All people: 16 results');
});

test('a person opens their public profile, and the feed links to it too', async ({ page }) => {
  await page.goto('/discover?q=amara');
  await page.getByRole('link', { name: 'Amara Okafor' }).click();
  await expect(page).toHaveURL('/people/mem-amara');
  await expect(page.getByRole('heading', { level: 1, name: 'Amara Okafor' })).toBeVisible();
  await expect(page).toHaveTitle(/Amara Okafor/);
  await expect(page.getByRole('list', { name: 'Disciplines' })).toContainText('Actor · primary');
  await expect(page.getByRole('list', { name: 'Disciplines' })).toContainText('Voice artist');
  await expect(
    page.getByText('2 more items are shared with members only or on request.'),
  ).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Low Tide' })).toBeVisible();
  await expect(page.getByRole('note')).toContainText('fictional');

  await page.goto('/');
  // Exact: the comments link on her post also carries her name.
  await page.getByRole('feed').getByRole('link', { name: 'Amara Okafor', exact: true }).click();
  await expect(page).toHaveURL('/people/mem-amara');
});

test('an unknown profile is a real 404 with a way forward', async ({ page }) => {
  const response = await page.goto('/people/mem-nobody');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Go to Discover' }).click();
  await expect(page).toHaveURL('/discover');
});

test('the Discover proxy rejects invalid queries', async ({ request }) => {
  expect((await request.get('/api/discover?type=pets')).status()).toBe(400);
  const good = await request.get('/api/discover?type=projects&q=ferry');
  expect((await good.json()).page.total).toBe(1);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`Discover, a profile and the 404 page pass WCAG 2.2 AA (${colorScheme} mode)`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    for (const path of [
      '/discover',
      '/discover?type=projects',
      '/discover?q=zzzz',
      '/people/mem-amara',
      '/people/mem-nobody',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test.describe('phone width', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('Discover and a profile fit without horizontal scrolling, with 44px-plus controls', async ({
    page,
  }) => {
    for (const path of ['/discover', '/people/mem-amara']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      );
    }
    await page.goto('/discover');
    for (const control of [
      page.getByRole('searchbox'),
      page.getByLabel('Discipline', { exact: true }),
      page.getByRole('button', { name: 'Search' }),
    ]) {
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await expectNoAccessibilityViolations(page);
  });
});
