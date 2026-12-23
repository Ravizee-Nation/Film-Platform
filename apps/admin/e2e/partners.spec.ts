// Slice 14: partner seat oversight and rights complaints in the admin app.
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

test('without a staff identity no organization or complaint is shown', async ({ page }) => {
  for (const path of ['/seats', '/seats/org-harbor-lane', '/rights']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Staff sign-in required' })).toBeVisible();
    await expect(main(page)).not.toContainText('Harbor Lane');
    await expect(page.getByRole('article')).toHaveCount(0);
  }
});

test('a verification officer removes a seat with a reason; the only owner is never offered', async ({
  page,
}) => {
  await viewAs(page, 'Verification officer');
  await nav(page).getByRole('link', { name: 'Seats and subscriptions' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Seats and subscriptions' }),
  ).toBeVisible();
  await expect(page.getByRole('note').first()).toContainText('no plan or price has been decided');
  await page.getByRole('link', { name: 'Bluecoat Talent' }).click();
  await expect(page).toHaveURL('/seats/org-bluecoat');
  await expect(page.getByRole('heading', { level: 1, name: 'Bluecoat Talent' })).toBeVisible();

  const card = page.getByRole('article', { name: 'Remove a seat' });
  await expect(card.getByRole('radio', { name: /Fiona Blake/ })).toHaveCount(0);
  await expect(card).toContainText('The only owner seat is not offered');

  // The browser blocks an empty reason; the server would refuse it too.
  const choice = card.getByRole('radio').first();
  const label = (await choice.locator('xpath=..').textContent())!.trim();
  const holder = label.replace(/ \(.*$/, '');
  await choice.check();
  await card.getByRole('button', { name: 'Remove seat' }).click();
  await expect(card.getByLabel(/Reason \(required/)).toBeFocused();

  const reason = `Left the agency; confirmed by the owner (check ${Date.now()}).`;
  await card.getByLabel(/Reason \(required/).fill(reason);
  await card.getByRole('button', { name: 'Remove seat' }).click();
  await expect(page.getByRole('status')).toContainText(`${holder} no longer holds a seat`);
  await expect(page.getByRole('row').filter({ hasText: holder })).toContainText(
    'Removed by the agency',
  );

  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  const row = page.getByRole('row').filter({ hasText: reason });
  await expect(row).toContainText('seat.remove');
  await expect(row).toContainText('Bluecoat Talent');
  await expect(row).toContainText('Allowed');
});

test('a moderator works a rights complaint; an unconfirmed one cannot be taken down', async ({
  page,
}) => {
  await viewAs(page, 'Moderator');
  await nav(page).getByRole('link', { name: 'Rights complaints' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Rights complaints' })).toBeVisible();
  await expect(page.getByRole('note').first()).toContainText('not a legal notice procedure');
  expect(await page.content()).not.toContain('@example.test');

  const unconfirmed = page.getByRole('article', { name: 'Post by Lena Park' });
  if (await unconfirmed.getByRole('button', { name: 'Record decision' }).count()) {
    await expect(unconfirmed.getByRole('radio', { name: 'Take the item down' })).toHaveCount(0);
    await expect(unconfirmed).toContainText('Halden Literary has not confirmed');
  }

  const card = page
    .getByRole('article')
    .filter({ has: page.getByRole('radio', { name: 'Take the item down' }) })
    .first();
  const title = (await card.getByRole('heading', { level: 2 }).textContent())!;
  await card.getByRole('radio', { name: 'Take the item down' }).check();
  const reason = `The item uses the complainant's work without permission (check ${Date.now()}).`;
  await card.getByLabel(/Reason \(required/).fill(reason);
  await card.getByRole('button', { name: 'Record decision' }).click();
  const decided = page.getByRole('article', { name: title });
  await expect(decided.getByRole('status')).toContainText('taken down');
  await expect(decided.getByText(/Taken down by/)).toBeVisible();

  await nav(page).getByRole('link', { name: 'Security and audit' }).click();
  const row = page.getByRole('row').filter({ hasText: reason });
  await expect(row).toContainText('rights.decide');
  await expect(row).toContainText('Allowed');
});

test('roles without the permission are refused by the server', async ({ page }) => {
  await viewAs(page, 'Moderator');
  await expect(nav(page).getByRole('link', { name: /Seats/ })).toHaveCount(0);
  for (const path of ['/seats', '/seats/org-harbor-lane']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
    await expect(main(page)).not.toContainText('Ruth Adeyemi');
  }
  await viewAs(page, 'Verification officer');
  await expect(nav(page).getByRole('link', { name: /Rights complaints/ })).toHaveCount(0);
  await page.goto('/rights');
  await expect(page.getByRole('heading', { name: 'Restricted access' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
  const missing = await page.goto('/seats/org-does-not-exist');
  expect(missing).not.toBeNull();
  await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible();
});
