// Slice 16: a post or article on its own page with comments, and the post composer.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('a feed item opens on its own page with its latest comments', async ({ page }) => {
  await page.goto('/');
  const first = page.getByRole('feed').getByRole('article').first();
  const title = (await first.getByRole('heading', { level: 2 }).textContent())!;
  await first.getByRole('link', { name: /comments on/ }).click();
  await expect(page).toHaveURL(/\/posts\/demo-feed-001$/);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeAttached();
  await expect(page.getByRole('note').first()).toContainText('Demonstration article');
  const comments = page.getByRole('region', { name: 'Comments' });
  await expect(comments.getByText(/^Latest 4 of \d+ comments$/)).toBeVisible();
  await expect(comments.getByRole('listitem')).toHaveCount(4);
  await expect(comments.getByRole('note')).toContainText('open with member accounts');
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await comments.getByRole('listitem').first().getByRole('link').click();
  await expect(page).toHaveURL(/\/people\/mem-/);
});

test('an unknown post is a proper not-found page', async ({ page }) => {
  const response = await page.goto('/posts/demo-feed-999');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/not found|can.t find/i);
});

test('writing a post keeps a draft on this device and sends nothing', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Write a post' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Write a post' })).toBeVisible();
  await expect(page.getByRole('note')).toContainText('nothing is posted');

  await page.getByRole('button', { name: 'Check my post' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Write at least' })).toBeVisible();

  await page.getByRole('radio', { name: /A project update/ }).check();
  await page.getByLabel('Your post').fill('Email me at lena@example.test about the grade.');
  await page.getByRole('button', { name: 'Check my post' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Take out the email' })).toBeVisible();

  await page.getByLabel('Your post').fill('We locked picture on the short today.');
  await page.getByRole('button', { name: 'Check my post' }).click();
  await expect(page.getByRole('status')).toContainText('Nothing has been posted');

  await page.reload();
  await expect(page.getByLabel('Your post')).toHaveValue('We locked picture on the short today.');
  await expect(page.getByRole('radio', { name: /A project update/ })).toBeChecked();
  await page.getByRole('button', { name: 'Clear draft' }).click();
  await page.reload();
  await expect(page.getByLabel('Your post')).toHaveValue('');
  expect(writes).toEqual([]);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the post page and the composer pass the accessibility scan in ${scheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of ['/posts/demo-feed-001', '/posts/demo-feed-007', '/posts/new']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('at 320px wide nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/posts/demo-feed-001', '/posts/new']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  }
});
