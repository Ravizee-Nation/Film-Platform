// Slice 13: member accounts and submission oversight in the admin app.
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
const main = (page: Page) => page.getByRole('main');

test('without a staff identity no account or submission is shown', async ({ page }) => {
  for (const path of ['/people', '/people/mem-amara', '/submissions']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Staff sign-in required' })).toBeVisible();
    await expect(main(page)).not.toContainText('Amara');
    await expect(page.getByRole('article')).toHaveCount(0);
  }
});

test('a support agent finds an account, sees it masked, and cannot change it', async ({ page }) => {
  await viewAs(page, 'Support agent');
  await nav(page).getByRole('link', { name: 'People' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
  await expect(page.getByRole('note').first()).toContainText('These people are fictional');

  await page.getByRole('searchbox').fill('okaf');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL('/people?q=okaf&status=');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(page.locator('tbody tr')).toContainText('a••••@example.test');
  expect(await page.content()).not.toContain('amara.okafor@example.test');

  await page.getByRole('link', { name: 'Amara Okafor' }).click();
  await expect(page).toHaveURL('/people/mem-amara');
  await expect(page.getByRole('heading', { level: 1, name: 'Amara Okafor' })).toBeVisible();
  await expect(page.getByRole('note').first()).toContainText('recorded in the audit log');
  await expect(
    page.getByRole('heading', { name: 'You can look up accounts, not change them' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Record action' })).toHaveCount(0);
  expect(await page.content()).not.toContain('amara.okafor@example.test');

  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  const viewed = page
    .getByRole('row')
    .filter({ hasText: 'person.view' })
    .filter({ hasText: 'Amara Okafor' });
  await expect(viewed.first()).toContainText('Support agent');
});

test('part of an email address finds nobody; the whole address finds one', async ({ page }) => {
  await viewAs(page, 'Support agent');
  await page.goto(`/people?q=${encodeURIComponent('@example.test')}`);
  await expect(page.getByRole('heading', { name: 'No accounts match' })).toBeVisible();
  await page.goto(`/people?q=${encodeURIComponent('amara.okafor@example.test')}`);
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.goto('/people?status=suspended');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(page.locator('tbody tr')).toContainText('Suspended');
  const missing = await page.goto('/people/mem-does-not-exist');
  expect(missing).not.toBeNull();
  await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible();
});

test("a moderator changes an account's standing with a reason, and it is in the history and the audit log", async ({
  page,
}) => {
  await viewAs(page, 'Moderator');
  await page.goto('/people/mem-victor-hale');
  await expect(page.getByRole('heading', { level: 1, name: 'Victor Hale' })).toBeVisible();
  const card = page.getByRole('article', { name: "Change this account's standing" });

  // The browser blocks an empty reason; the server would refuse it too.
  const choice = card.getByRole('radio').first();
  await choice.check();
  await card.getByRole('button', { name: 'Record action' }).click();
  await expect(card.getByLabel(/Reason \(required/)).toBeFocused();

  const reason = `Reported for an unsafe request to meet alone (check ${Date.now()}).`;
  await card.getByLabel(/Reason \(required/).fill(reason);
  await card.getByRole('button', { name: 'Record action' }).click();
  await expect(card.getByRole('status')).toContainText('Victor Hale is now');
  await expect(
    page.getByRole('table', { name: 'Account history, newest first' }).getByRole('row').nth(1),
  ).toContainText(reason);

  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  const row = page.getByRole('row').filter({ hasText: reason });
  await expect(row).toContainText(/person\.(restrict|suspend|reinstate)/);
  await expect(row).toContainText('Victor Hale');
  await expect(row).toContainText('Allowed');
});

test('a moderator ends access to a flagged submission without ever opening the work', async ({
  page,
}) => {
  await viewAs(page, 'Moderator');
  await nav(page).getByRole('link', { name: 'Submission oversight' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Submission oversight' })).toBeVisible();
  await expect(page.getByRole('note').first()).toContainText('no access is really changed');
  // Nothing on the page leads to a work: no link, no download.
  await expect(main(page).getByRole('link')).toHaveCount(0);

  const card = page
    .getByRole('article')
    .filter({ has: page.getByRole('button', { name: 'Record decision' }) })
    .first();
  const title = (await card.getByRole('heading', { level: 2 }).textContent())!;
  await expect(card).toContainText('You cannot open this work.');
  await card.getByRole('radio', { name: 'End recipient access' }).check();
  const reason = `Access should have ended with the listing (check ${Date.now()}).`;
  await card.getByLabel(/Reason \(required/).fill(reason);
  await card.getByRole('button', { name: 'Record decision' }).click();
  const decided = page.getByRole('article', { name: title });
  await expect(decided.getByRole('status')).toContainText('access ended');
  await expect(decided.getByText(/Access ended by/)).toBeVisible();
  await expect(
    decided.getByText('Can open it now').locator('xpath=following-sibling::dd'),
  ).toHaveText('Nobody');

  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  const row = page.getByRole('row').filter({ hasText: reason });
  await expect(row).toContainText('submission.decide');
  await expect(row).toContainText(title);
});

test('roles without the permission are refused by the server', async ({ page }) => {
  await viewAs(page, 'Verification officer');
  await expect(nav(page).getByRole('link', { name: /^People/ })).toHaveCount(0);
  for (const path of ['/people', '/people/mem-amara', '/submissions']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
    await expect(main(page)).not.toContainText('Amara');
  }
  await viewAs(page, 'Support agent');
  await expect(nav(page).getByRole('link', { name: /Submission oversight/ })).toHaveCount(0);
  await page.goto('/submissions');
  await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
});
