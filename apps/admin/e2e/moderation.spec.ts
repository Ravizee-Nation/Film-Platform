// Slice 12: listing approvals and the moderation queue in the admin app.
import { expect, test, type Page } from '@playwright/test';

async function viewAs(page: Page, role: string) {
  await page.goto('/');
  await page.getByLabel('View as').selectOption({ label: role });
  // Wait for the role change itself: the address is already "/" before it completes.
  await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'POST'),
    page.getByRole('button', { name: 'Switch' }).click(),
  ]);
  await expect(page).toHaveURL('/');
  await expect(page.getByLabel('View as').locator('option:checked')).toHaveText(role);
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'Admin' });
const waitingCards = (page: Page) =>
  page.getByRole('article').filter({ has: page.getByRole('button', { name: 'Record decision' }) });

test('without a staff identity neither queue is shown', async ({ page }) => {
  for (const path of ['/listings', '/reports']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Staff sign-in required' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
  }
});

test('a listing decision needs a reason, is confirmed, and appears in the audit log', async ({
  page,
}) => {
  await viewAs(page, 'Moderator');
  await nav(page).getByRole('link', { name: 'Listing approvals' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Listing approvals' })).toBeVisible();
  await expect(page.getByRole('note').first()).toContainText('nothing is published');

  const card = waitingCards(page).first();
  const title = (await card.getByRole('heading', { level: 2 }).textContent())!;
  await expect(card.getByRole('list', { name: 'Automatic checks' })).toBeVisible();

  // The browser blocks an empty reason; the server would refuse it too.
  await card.getByRole('radio', { name: 'Request changes' }).check();
  await card.getByRole('button', { name: 'Record decision' }).click();
  await expect(card.getByLabel(/Reason \(required/)).toBeFocused();

  const reason = `Please state the shoot dates and day rate (check ${Date.now()}).`;
  await card.getByLabel(/Reason \(required/).fill(reason);
  await card.getByRole('button', { name: 'Record decision' }).click();
  const decided = page.getByRole('article', { name: title });
  await expect(decided.getByRole('status')).toContainText('sent back for changes');
  await expect(decided.getByText(/Changes requested by/)).toBeVisible();
  await expect(decided.getByRole('button', { name: 'Record decision' })).toHaveCount(0);

  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  const row = page.getByRole('row').filter({ hasText: reason });
  await expect(row).toContainText('listing.decide');
  await expect(row).toContainText(title);
  await expect(row).toContainText('Allowed');
});

test('a listing from an unverified organization cannot be approved', async ({ page }) => {
  await viewAs(page, 'Verification officer');
  await page.goto('/listings');
  const card = page.getByRole('article', {
    name: 'Sound recordist for a two-day documentary shoot',
  });
  await expect(card.getByRole('note')).toContainText('Asante Films is not verified yet');
  await expect(card.getByRole('radio', { name: 'Approve' })).toHaveCount(0);
  await expect(card.getByRole('radio', { name: 'Request changes' })).toBeVisible();
  await expect(card.getByRole('radio', { name: 'Reject' })).toBeVisible();
});

test('a moderator works a report; the reporter is never shown', async ({ page }) => {
  await viewAs(page, 'Moderator');
  await nav(page).getByRole('link', { name: 'Reports and moderation' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Reports and moderation' }),
  ).toBeVisible();
  await expect(page.getByRole('note').first()).toContainText('nothing is really removed');
  await expect(page.getByRole('main')).not.toContainText(/Reported by [A-Z]/);

  const card = waitingCards(page).first();
  const label = (await card.getByRole('heading', { level: 2 }).textContent())!;
  await expect(card.getByRole('blockquote', { name: 'Reported content' })).toBeVisible();
  await card.getByRole('radio', { name: 'Remove content' }).check();
  const reason = `Breaks the rules on requests for money (check ${Date.now()}).`;
  await card.getByLabel(/Reason \(required/).fill(reason);
  await card.getByRole('button', { name: 'Record decision' }).click();
  const decided = page.getByRole('article', { name: label });
  await expect(decided.getByRole('status')).toContainText('removed');
  await expect(decided.getByText(/Removed by/)).toBeVisible();

  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  const row = page.getByRole('row').filter({ hasText: reason });
  await expect(row).toContainText('report.decide');
  await expect(row).toContainText(label);
});

test('roles without the permission are refused by the server on both queues', async ({ page }) => {
  await viewAs(page, 'Verification officer');
  await expect(nav(page).getByRole('link', { name: /Reports and moderation/ })).toHaveCount(0);
  await page.goto('/reports');
  await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);

  await viewAs(page, 'Support agent');
  await expect(nav(page).getByRole('link', { name: /Listing approvals/ })).toHaveCount(0);
  await page.goto('/listings');
  await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);

  await viewAs(page, 'Agency owner');
  await page.goto('/audit');
  const denied = page.getByRole('row').filter({ hasText: 'access.denied' });
  await expect(denied.filter({ hasText: 'GET /admin/v1/content-reports' }).first()).toContainText(
    'reports.review',
  );
  await expect(denied.filter({ hasText: 'GET /admin/v1/listing-reviews' }).first()).toContainText(
    'listings.review',
  );
});

test('the overview links to both queues with live counts', async ({ page }) => {
  await viewAs(page, 'Moderator');
  const listings = page.getByRole('row', { name: /Listings awaiting approval/ });
  await expect(listings.getByRole('link')).toHaveAttribute('href', '/listings');
  await expect(
    page.getByRole('row', { name: /Reports to review/ }).getByRole('link'),
  ).toHaveAttribute('href', '/reports');
});
