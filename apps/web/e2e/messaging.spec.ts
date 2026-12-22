import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const main = (page: Page) => page.getByRole('main');

test('Messages: a fictional inbox with filters that each have their own address', async ({
  page,
}) => {
  await page.goto('/messages');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Messages');
  await expect(main(page).getByRole('note')).toContainText('nothing can be sent');
  const inbox = page.getByRole('list', { name: 'Inbox' });
  await expect(inbox.getByRole('link', { name: 'Northlight Pictures' })).toBeVisible();
  await expect(inbox.getByRole('link', { name: 'Dale Mercer' })).toHaveCount(0);
  await expect(main(page).locator('button, input, textarea')).toHaveCount(0);

  await page.getByRole('link', { name: /^Unread/ }).click();
  await expect(page).toHaveURL('/messages?filter=unread');
  await expect(page.getByRole('link', { name: /^Unread/ })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('link', { name: 'Amara Okafor' })).toHaveCount(0);

  await page.getByRole('link', { name: /^Requests/ }).click();
  await expect(page).toHaveURL('/messages?filter=requests');
  await expect(page.getByRole('link', { name: 'Dale Mercer' })).toBeVisible();
  await expect(
    page.locator('li.row', { hasText: 'Dale Mercer' }).getByText('Not verified'),
  ).toBeVisible();

  // An unknown filter falls back to the inbox instead of failing.
  await page.goto('/messages?filter=spam');
  await expect(page.getByRole('list', { name: 'Inbox' })).toBeVisible();
});

test('a conversation can be read but not replied to, and links to what it is about', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/messages');
  await page.getByRole('link', { name: 'Northlight Pictures' }).click();
  await expect(page).toHaveURL('/messages/con-northlight-pitch');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Northlight Pictures');
  await expect(page).toHaveTitle(/Messages: Northlight Pictures/);
  const messages = page.getByRole('region', { name: 'Messages' });
  await expect(messages.getByRole('listitem')).toHaveCount(3);
  await expect(messages.getByRole('listitem').first()).toContainText('You');
  await expect(page.getByRole('heading', { name: 'Replying is not available yet' })).toBeVisible();
  await expect(main(page).locator('button, input, textarea')).toHaveCount(0);

  await page.getByRole('link', { name: 'Pitch decks wanted: stories set outside London' }).click();
  await expect(page).toHaveURL('/opportunities/opp-northlight-regional-stories');
  expect(sent).toEqual([]);
});

test('a request from an unverified person carries a warning and cannot be accepted here', async ({
  page,
}) => {
  await page.goto('/messages/req-unverified-offer');
  await expect(
    page.getByRole('heading', { name: 'You are not connected to Dale Mercer' }),
  ).toBeVisible();
  await expect(page.getByText(/Never pay a fee to have your work read/)).toBeVisible();
  await expect(main(page).locator('button')).toHaveCount(0);
  await page.getByRole('link', { name: /Back to message requests/ }).click();
  await expect(page).toHaveURL('/messages?filter=requests');
});

test('an unknown conversation is a not-found page', async ({ page }) => {
  const response = await page.goto('/messages/con-does-not-exist');
  expect(response?.status()).toBe(404);
});

test('Notifications: grouped, filterable, and each leads to what it is about', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Notifications' }).click();
  await expect(page).toHaveURL('/notifications');
  await expect(main(page).getByRole('note')).toContainText('cannot be marked as read');
  // "Today" is checked in unit tests with a fixed clock: just after midnight UTC the
  // newest sample notification is yesterday's, so that group is correctly absent here.
  await expect(page.getByRole('heading', { name: 'This week' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Earlier' })).toBeVisible();

  await page.getByRole('link', { name: /^Unread/ }).click();
  await expect(page).toHaveURL('/notifications?filter=unread');
  await expect(page.getByText('Community guidelines updated')).toHaveCount(0);

  await page.getByRole('link', { name: 'Nadia Rahman sent a message request' }).click();
  await expect(page).toHaveURL('/messages/req-nadia-edit');
  await expect(page.getByRole('link', { name: 'View profile' })).toHaveAttribute(
    'href',
    '/people/mem-nadia',
  );
});

test('notification settings are kept on this device and shared with setup', async ({ page }) => {
  await page.goto('/notifications');
  await page.getByRole('link', { name: 'Notification settings' }).click();
  await expect(page).toHaveURL('/notifications/settings');
  const news = page.getByRole('checkbox', { name: /Industry news/ });
  await expect(news).not.toBeChecked();
  await news.check();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /Industry news/ })).toBeChecked();
  const stored = await page.evaluate(() =>
    JSON.parse(window.localStorage.getItem('onboarding-draft') ?? 'null'),
  );
  expect(stored.notifications.news).toBe(true);
  await expectNoAccessibilityViolations(page);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`Messages and Notifications pass WCAG 2.2 AA (${scheme} mode)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of [
      '/messages',
      '/messages?filter=requests',
      '/messages/con-northlight-pitch',
      '/messages/req-unverified-offer',
      '/notifications',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('at 320px wide nothing scrolls sideways and links are at least 44px tall', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/messages', '/messages/con-northlight-pitch', '/notifications']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  }
  await page.goto('/messages');
  for (const link of await main(page).locator('a.chip, a.row__title').all()) {
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});
