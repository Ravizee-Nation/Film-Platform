import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SECTIONS = [
  { label: 'Discover', path: '/' },
  { label: 'Opportunities', path: '/opportunities' },
  { label: 'Messages', path: '/messages' },
  { label: 'Profile', path: '/profile' },
];

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('the four sections are reachable from the navigation, each marked as current', async ({
  page,
}) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const { label, path } of SECTIONS) {
    await nav.getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1, name: label })).toBeVisible();
    await expect(nav.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
  }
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
    for (const path of [...SECTIONS.map((s) => s.path), '/status']) {
      await page.goto(path);
      await expectNoAccessibilityViolations(page);
    }
  });
}

test.describe('phone width', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('navigation becomes a bottom tab bar with 48px-plus targets and no horizontal scroll', async ({
    page,
  }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    const box = await nav.boundingBox();
    expect(box!.y + box!.height).toBeGreaterThan(844 - 2);
    for (const { label } of SECTIONS) {
      const link = await nav.getByRole('link', { name: label }).boundingBox();
      expect(link!.height).toBeGreaterThanOrEqual(48);
    }
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
    await expectNoAccessibilityViolations(page);
  });
});
