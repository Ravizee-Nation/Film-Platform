import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SECTIONS = [
  { label: 'Home', path: '/' },
  { label: 'Discover', path: '/discover' },
  { label: 'Opportunities', path: '/opportunities' },
  { label: 'Messages', path: '/messages' },
  { label: 'Profile', path: '/profile' },
];
const OTHER_PAGES = ['/notifications', '/status'];

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('the five sections are reachable from the navigation, each marked as current', async ({
  page,
}) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const { label, path } of SECTIONS) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1, name: label })).toBeVisible();
    await expect(nav.getByRole('link', { name: label, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
  }
});

test('Home shows the live feed from the API: pinned agency news first, marked as demonstration', async ({
  page,
}) => {
  await page.goto('/');
  const feed = page.getByRole('feed', { name: 'All feed' });
  const articles = feed.getByRole('article');
  await expect(articles).toHaveCount(6);
  await expect(articles.first()).toContainText('Ravizee Nation Agency');
  await expect(articles.first()).toContainText('Pinned · Industry news');
  await expect(page.getByRole('note')).toContainText('fictional');
});

test('filtering the feed and loading more', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Casting' }).click();
  const casting = page.getByRole('feed', { name: 'Casting feed' });
  await expect(casting.getByRole('article')).toHaveCount(2);
  await expect(casting.getByRole('article').first()).toContainText('Casting call');
  await expect(page.getByRole('button', { name: 'Casting' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await page.getByRole('button', { name: 'All', exact: true }).click();
  const all = page.getByRole('feed', { name: 'All feed' });
  await expect(all.getByRole('article')).toHaveCount(6);
  await page.getByRole('button', { name: 'Load more' }).click();
  await expect(all.getByRole('article')).toHaveCount(12);
  await page.getByRole('button', { name: 'Load more' }).click();
  await expect(all.getByRole('article')).toHaveCount(18);
  await expect(page.getByText("You're all caught up.")).toBeVisible();
});

test('a feed link opens the listing it is about, and the bell opens Notifications', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'View casting call' }).first().click();
  await expect(page).toHaveURL('/opportunities/opp-salt-road-mara');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Mara');
  await page.getByRole('link', { name: 'Notifications' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('note')).toContainText(
    'Demonstration notifications',
  );
});

test('the feed proxy rejects invalid queries', async ({ request }) => {
  expect((await request.get('/api/feed?filter=nonsense')).status()).toBe(400);
  expect((await request.get('/api/feed?limit=999')).status()).toBe(400);
  const good = await request.get('/api/feed?filter=jobs&limit=2');
  expect(good.status()).toBe(200);
  expect((await good.json()).page.items).toHaveLength(2);
});

test('the system status page shows the live API status', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'System status' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'System status' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('API: ok');
});

test('keyboard users can skip straight to the content', async ({ page }) => {
  await page.goto('/opportunities');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`no WCAG 2.2 AA violations on any page (${colorScheme} mode)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const path of [...SECTIONS.map((s) => s.path), ...OTHER_PAGES]) {
      await page.goto(path);
      if (path === '/') await expect(page.getByRole('article').first()).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test.describe('phone width', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('five-tab bottom bar: 48px-plus targets, no clipped labels, no horizontal scroll', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('article').first()).toBeVisible();
    const nav = page.getByRole('navigation', { name: 'Main' });
    const box = await nav.boundingBox();
    expect(box!.y + box!.height).toBeGreaterThan(844 - 2);
    for (const { label } of SECTIONS) {
      const link = nav.getByRole('link', { name: label, exact: true });
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      const clipped = await link
        .locator('span')
        .evaluate((el) => el.scrollWidth > el.clientWidth + 1);
      expect(clipped, `${label} label is clipped`).toBe(false);
    }
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
    await expectNoAccessibilityViolations(page);
  });

  test('narrowest supported phone (320px): the tab bar and feed still fit', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await expect(page.getByRole('article').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
});
