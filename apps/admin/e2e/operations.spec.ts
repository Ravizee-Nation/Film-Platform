// Slice 15: profile review, support, announcements, insights, system, roles and settings.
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
const PATHS = [
  '/profiles',
  '/support',
  '/announcements',
  '/insights',
  '/system',
  '/staff',
  '/settings',
];

async function decideFirst(page: Page, option: string, action: string) {
  const card = page
    .getByRole('article')
    .filter({ has: page.getByRole('button', { name: 'Record decision' }) })
    .first();
  const title = (await card.getByRole('heading', { level: 2 }).textContent())!;
  await card.getByRole('radio', { name: option }).check();
  const reason = `Checked and recorded for this case (check ${Date.now()}).`;
  await card.getByLabel(/Reason \(required/).fill(reason);
  await card.getByRole('button', { name: 'Record decision' }).click();
  await expect(page.getByRole('article', { name: title }).getByRole('status')).toContainText(
    'audit log',
  );
  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  const row = page.getByRole('row').filter({ hasText: reason });
  await expect(row).toContainText(action);
  await expect(row).toContainText(title);
}

test('without a staff identity none of these modules shows anything', async ({ page }) => {
  for (const path of PATHS) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Staff sign-in required' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
    await expect(page.getByRole('table')).toHaveCount(0);
  }
});

test('a moderator decides a flagged profile with a reason', async ({ page }) => {
  await viewAs(page, 'Moderator');
  await nav(page).getByRole('link', { name: 'Profile review' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Profile review' })).toBeVisible();
  await expect(page.getByRole('note').first()).toContainText('no profile is really hidden');
  await decideFirst(page, 'Ask the member to change it', 'profile.review');
});

test('a support agent resolves a request with a reason', async ({ page }) => {
  await viewAs(page, 'Support agent');
  await nav(page).getByRole('link', { name: 'Support and incidents' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Support and incidents' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('@example.test');
  await decideFirst(page, 'Resolved', 'support.decide');
});

test('an editor writes a draft, publishes it and withdraws it', async ({ page }) => {
  await viewAs(page, 'Editor');
  await nav(page).getByRole('link', { name: 'Announcements' }).click();
  await expect(page.getByRole('note').first()).toContainText('does not reach the Home feed yet');
  const title = `Showcase dates ${Date.now()}`;
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Message').fill('The winter showcase runs from 12 to 14 February.');
  await page.getByLabel('Who sees it').selectOption({ label: 'Creators' });
  await page.getByRole('button', { name: 'Save as draft' }).click();
  await expect(page.getByRole('status').first()).toContainText('saved as a draft');

  const card = page.getByRole('article', { name: title });
  await expect(card).toContainText('Draft');
  await expect(card).toContainText('For creators');
  await card.getByRole('button', { name: 'Publish' }).click();
  await expect(card.getByText('Published', { exact: true })).toBeVisible();

  const reason = `Dates changed after publication (check ${Date.now()}).`;
  await card.getByLabel(/Reason for withdrawing/).fill(reason);
  await card.getByRole('button', { name: 'Withdraw' }).click();
  await expect(card.getByText('Withdrawn', { exact: true })).toBeVisible();
  await expect(card.getByRole('button')).toHaveCount(0);

  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  const rows = page.getByRole('row').filter({ hasText: title });
  await expect(rows).toHaveCount(3);
  await expect(rows.filter({ hasText: 'announcement.withdraw' })).toContainText(reason);
});

test('an analyst sees totals and live system checks, and nothing else', async ({ page }) => {
  await viewAs(page, 'Analyst');
  await nav(page).getByRole('link', { name: 'Insights' }).click();
  await expect(page.getByRole('table', { name: 'Trust and safety' })).toContainText('Fewer than 5');
  await expect(page.getByRole('note').first()).toContainText('These numbers are invented');
  await nav(page).getByRole('link', { name: 'System health' }).click();
  await expect(page.getByRole('row', { name: /Database/ })).toContainText('Reachable.');
  await expect(page.getByRole('row', { name: /Staff sign-in/ })).toContainText('Preview mode');
  for (const path of ['/profiles', '/support', '/announcements', '/staff', '/settings']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
  }
});

test('only the agency owner sees roles and settings; an administrator is refused', async ({
  page,
}) => {
  await viewAs(page, 'Agency owner');
  await nav(page).getByRole('link', { name: 'Roles and access' }).click();
  await expect(page.getByRole('table', { name: 'Staff' }).getByRole('row')).toHaveCount(9);
  await expect(page.getByRole('row', { name: /Omar Haddad/ })).toContainText('Not set up');
  await expect(page.getByRole('table', { name: 'What each role can open' })).toBeVisible();
  await expect(page.getByRole('button', { name: /save|change|remove/i })).toHaveCount(0);
  await nav(page).getByRole('link', { name: 'Settings' }).click();
  await expect(
    page
      .getByRole('table', { name: 'Review targets' })
      .getByRole('row', { name: /Rights complaints/ }),
  ).toContainText('72 hours');
  await expect(
    page.getByRole('table', { name: 'Modes' }).getByRole('row', { name: /Demonstration content/ }),
  ).toContainText('On');
  await viewAs(page, 'Administrator');
  for (const path of ['/staff', '/settings']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
  }
});
