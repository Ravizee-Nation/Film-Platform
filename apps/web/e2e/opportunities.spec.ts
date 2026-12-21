import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const MARA = '/opportunities/opp-salt-road-mara';
// Next.js adds its own (empty) alert region for route changes, so name ours.
const errorSummary = (page: Page) => page.getByRole('alert').filter({ hasText: 'attention' });

test('Opportunities lists live listings, most urgent first, and shows more on request', async ({
  page,
}) => {
  await page.goto('/opportunities');
  await expect(page.getByRole('status')).toHaveText('All opportunities: 14 listings');
  const cards = page.getByRole('article');
  await expect(cards).toHaveCount(9);
  await expect(cards.first()).toContainText('Session vocalist');
  await expect(cards.first()).toContainText('Closing soon');
  await expect(page.getByRole('note')).toContainText('fictional');
  await page.getByRole('button', { name: 'Show more (5 left)' }).click();
  await expect(cards).toHaveCount(14);
  await expect(cards.last()).toContainText('Closed');
});

test('type, filters and search update the results and the address, which can be reloaded', async ({
  page,
}) => {
  await page.goto('/opportunities');
  await page.getByRole('button', { name: 'Casting', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Casting: 4 listings');
  await expect(page).toHaveURL('/opportunities?category=casting');

  await page.getByLabel('Location').selectOption('London');
  await page.getByLabel('Paid only').check();
  await expect(page.getByRole('status')).toHaveText('Casting: in London, paid only: 2 listings');
  await expect(page).toHaveURL('/opportunities?category=casting&location=London&paid=true');

  await page.reload();
  await expect(page.getByRole('status')).toHaveText('Casting: in London, paid only: 2 listings');
  await expect(page.getByRole('button', { name: 'Casting', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByLabel('Paid only')).toBeChecked();

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('searchbox').fill('pitch');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('article', { name: /Pitch clinic/ })).toBeVisible();
  await expect(page).toHaveURL('/opportunities?q=pitch');

  await page.getByRole('searchbox').fill('zeppelin');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('heading', { name: 'No listings match' })).toBeVisible();
  await page.getByRole('button', { name: 'Show all opportunities' }).click();
  await expect(page.getByRole('status')).toHaveText('All opportunities: 14 listings');
});

test('a listing shows what it is, who can apply, what is needed and how work is treated', async ({
  page,
}) => {
  await page.goto('/opportunities');
  await page.getByRole('link', { name: /Lead role: "Mara"/ }).click();
  await expect(page).toHaveURL(MARA);
  await expect(page).toHaveTitle(/Mara/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Lead role: "Mara"');
  await expect(page.getByText('Harbor Lane Casting ✓ Verified partner')).toBeVisible();
  await expect(page.getByText('Paid · Union scale')).toBeVisible();
  await expect(page.getByText(/Closes \d{1,2} \w{3} \d{4} · 28 days left/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Who can apply' })).toBeVisible();
  await expect(page.getByText('You must be 18 or over.')).toBeVisible();
  await expect(page.getByText('Self-tape of scene 14')).toBeVisible();
  await expect(page.getByText(/stay yours/)).toBeVisible();
  await expect(page.getByText(/not by the platform/)).toBeVisible();
  await page.getByRole('link', { name: 'Prepare an application' }).click();
  await expect(page).toHaveURL(`${MARA}/apply`);
});

test('a closed listing stays readable but cannot be applied for, even by address', async ({
  page,
}) => {
  await page.goto('/opportunities/opp-harbor-voices-closed');
  await expect(page.getByRole('heading', { name: 'This listing has closed' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Prepare/ })).toHaveCount(0);
  await page.goto('/opportunities/opp-harbor-voices-closed/apply');
  await expect(page.getByRole('heading', { name: 'This listing has closed' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Check my/ })).toHaveCount(0);
});

test('unknown listings show the not-found page with a 404 status', async ({ page }) => {
  for (const path of ['/opportunities/opp-nope', '/opportunities/opp-nope/apply']) {
    const response = await page.goto(path);
    expect(response!.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
});

test('preparing an application: errors, completion, saved on this device, and clearing', async ({
  page,
}) => {
  await page.goto(`${MARA}/apply`);
  await expect(page.getByRole('note')).toContainText('Nothing is sent');
  await expect(page.getByRole('button', { name: /send|submit/i })).toHaveCount(0);

  await page.getByRole('button', { name: 'Check my application' }).click();
  const summary = errorSummary(page);
  await expect(summary.getByRole('heading')).toHaveText('6 things need attention');
  await expect(summary).toBeFocused();
  // A link in the summary moves focus to the field it names.
  await summary.getByRole('link', { name: /Which accents/ }).click();
  await expect(page.getByLabel('Which accents can you hold for a full shoot?')).toBeFocused();

  await page.getByLabel(/^Headshot/).check();
  await page.getByLabel(/^Self-tape of scene 14/).check();
  await page.getByLabel(/^Acting CV/).check();
  await page
    .getByRole('group', { name: 'Are you available for the whole shoot?' })
    .getByLabel('Yes')
    .check();
  await page.getByLabel('Which accents can you hold for a full shoot?').fill('Geordie, RP');
  await page.getByLabel(/This is my own work/).check();
  await expect(page.getByText('6 of 6 required items done.')).toBeVisible();
  await expect(errorSummary(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Check my application' }).click();
  const done = page.getByRole('heading', { name: 'Your draft is complete' });
  await expect(done).toBeVisible();
  await expect(page.getByText('Nothing has been sent.')).toBeVisible();

  // The draft survives a reload, in this browser only.
  await page.reload();
  await expect(page.getByText('We restored the draft you started in this browser.')).toBeVisible();
  await expect(page.getByLabel('Which accents can you hold for a full shoot?')).toHaveValue(
    'Geordie, RP',
  );
  await expect(page.getByLabel(/^Headshot/)).toBeChecked();
  // Drafts are per listing.
  await page.goto('/opportunities/opp-ballroom/apply');
  await expect(page.getByLabel(/^Headshot/)).not.toBeChecked();

  await page.goto(`${MARA}/apply`);
  await page.getByRole('button', { name: 'Clear draft' }).click();
  await page.getByRole('button', { name: 'Yes, clear it' }).click();
  await expect(page.getByLabel('Which accents can you hold for a full shoot?')).toHaveValue('');
  await page.reload();
  await expect(page.getByText(/We restored/)).toHaveCount(0);
});

test('nothing about a draft leaves the browser', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto(`${MARA}/apply`);
  await page.getByLabel('Which accents can you hold for a full shoot?').fill('Geordie');
  await page.getByLabel('Note to the reviewer (optional)').fill('A private note');
  await page.getByRole('button', { name: 'Check my application' }).click();
  await expect(errorSummary(page)).toBeVisible();
  expect(writes).toEqual([]);
});

test('an event is a request for a place, with no materials', async ({ page }) => {
  await page.goto('/opportunities/evt-mcr-meetup');
  await expect(page.getByText('Everyone', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Prepare a request for a place' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Request a place' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'What to prepare' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Check my request' }).click();
  await expect(page.getByRole('heading', { name: 'Your draft is complete' })).toBeVisible();
});

test('the opportunities proxy rejects invalid queries', async ({ request }) => {
  expect((await request.get('/api/opportunities?category=lottery')).status()).toBe(400);
  expect((await request.get('/api/opportunities?limit=999')).status()).toBe(400);
  const good = await request.get('/api/opportunities?category=events');
  expect(good.status()).toBe(200);
  expect((await good.json()).page.total).toBe(2);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`Opportunities, a listing, a closed listing and the form pass WCAG 2.2 AA (${colorScheme} mode)`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    for (const path of [
      '/opportunities',
      '/opportunities?q=zeppelin',
      MARA,
      '/opportunities/opp-harbor-voices-closed',
      '/opportunities/evt-pitch-clinic/apply',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
    // The form in its three states: untouched, with errors, complete.
    await page.goto(`${MARA}/apply`);
    await expectNoAccessibilityViolations(page);
    await page.getByRole('button', { name: 'Check my application' }).click();
    await expect(errorSummary(page)).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await page.goto('/opportunities/evt-mcr-meetup/apply');
    await page.getByRole('button', { name: 'Check my request' }).click();
    await expect(page.getByRole('heading', { name: 'Your draft is complete' })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });
}

test.describe('phone width', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('list, listing and form fit without horizontal scrolling, with 44px-plus controls', async ({
    page,
  }) => {
    for (const path of ['/opportunities', MARA, `${MARA}/apply`]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      );
    }
    await page.getByRole('button', { name: 'Check my application' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
    for (const control of [
      page.getByRole('button', { name: 'Check my application' }),
      page.getByLabel('Which accents can you hold for a full shoot?'),
      page.getByLabel(/^Headshot/).locator('xpath=ancestor::label'),
    ]) {
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await expectNoAccessibilityViolations(page);
  });

  test('at 320px wide nothing scrolls sideways', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const path of ['/opportunities', MARA, `${MARA}/apply`]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
    }
  });
});
