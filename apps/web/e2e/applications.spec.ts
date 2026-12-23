// Slice 17: the applications tracker, one application's receipt and timeline, and saved listings.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test('the tracker lists the sample applications and filters them by address', async ({ page }) => {
  await page.goto('/opportunities');
  await page
    .getByRole('navigation', { name: 'Your opportunities' })
    .getByRole('link', { name: 'My applications' })
    .click();
  await expect(page).toHaveURL('/applications');
  await expect(page.getByRole('heading', { level: 1, name: 'My applications' })).toBeVisible();
  await expect(page.getByRole('note')).toContainText('nothing has been sent');
  await expect(page.getByRole('list', { name: 'All' }).locator('> li')).toHaveCount(5);

  const filters = page.getByRole('navigation', { name: 'Application filters' });
  await filters.getByRole('link', { name: 'In progress (3)' }).click();
  await expect(page).toHaveURL('/applications?filter=open');
  await expect(page.getByRole('list', { name: 'In progress' }).locator('> li')).toHaveCount(3);
  await filters.getByRole('link', { name: 'Finished (2)' }).click();
  await expect(page.getByRole('list', { name: 'Finished' })).toContainText('Withdrawn');
  await expect(page.getByRole('list', { name: 'Finished' })).toContainText('Not selected');
});

test('an application shows its receipt, what was sent, the terms and its timeline', async ({
  page,
}) => {
  await page.goto('/applications');
  await page.getByRole('link', { name: /Pitch decks wanted/ }).click();
  await expect(page).toHaveURL('/applications/app-regional-stories');
  await expect(page).toHaveTitle(/Application: /);
  await expect(page.getByRole('region', { name: 'Your receipt' })).toContainText('RN-7K2M-4410');
  await expect(page.getByRole('region', { name: 'What you sent' })).toContainText(
    'You keep the copyright and ownership.',
  );
  const events = page.getByRole('region', { name: 'What has happened' }).getByRole('listitem');
  await expect(events).toHaveCount(3);
  await expect(events.first()).toContainText('You sent your application');
  await expect(events.last()).toContainText('You were shortlisted');
  await expect(page.getByText('NaN')).toHaveCount(0);
  await expect(page.getByRole('button')).toHaveCount(0);
  await page.getByRole('link', { name: 'View the listing' }).click();
  await expect(page).toHaveURL('/opportunities/opp-northlight-regional-stories');
});

test('an unknown application is a proper not-found page', async ({ page }) => {
  const response = await page.goto('/applications/app-nope');
  expect(response?.status()).toBe(404);
});

test('saving a listing keeps it on this device, and sends nothing', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/opportunities/saved');
  await expect(page.getByRole('heading', { name: 'Nothing saved yet' })).toBeVisible();

  await page.goto('/opportunities/opp-salt-road-mara');
  const save = page.getByRole('button', { name: /^Save / });
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: /^Save / })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await page.getByRole('link', { name: 'See saved opportunities' }).click();
  await expect(page).toHaveURL('/opportunities/saved');
  const saved = page.getByRole('list', { name: 'Saved opportunities' });
  await expect(saved.getByRole('article')).toHaveCount(1);
  await page.getByRole('button', { name: /^Remove .* from saved$/ }).click();
  await expect(page.getByRole('heading', { name: 'Nothing saved yet' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nothing saved yet' })).toBeVisible();
  expect(writes).toEqual([]);
});

test('a saved listing that no longer exists is counted, not shown', async ({ page }) => {
  await page.goto('/opportunities/saved');
  await page.evaluate(() =>
    window.localStorage.setItem('saved-listings', JSON.stringify(['opp-gone', 'opp-ballroom'])),
  );
  await page.reload();
  await expect(page.getByText('1 saved listing is no longer available.')).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Saved opportunities' }).getByRole('article'),
  ).toHaveCount(1);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the tracker, an application and the saved list pass the accessibility scan in ${scheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/opportunities/opp-salt-road-mara');
    await page.getByRole('button', { name: /^Save / }).click();
    for (const path of [
      '/applications',
      '/applications?filter=closed',
      '/applications/app-regional-stories',
      '/applications/app-harbor-voices',
      '/opportunities/saved',
      '/opportunities/opp-salt-road-mara',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      if (path === '/opportunities/saved') {
        await expect(page.getByRole('article')).toHaveCount(1);
      }
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('at 320px wide nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of [
    '/applications',
    '/applications/app-regional-stories',
    '/opportunities/saved',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  }
});
