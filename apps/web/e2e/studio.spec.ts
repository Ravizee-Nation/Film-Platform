import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

// Next.js adds its own (empty) alert region for route changes, so name ours.
const errorSummary = (page: Page) => page.getByRole('alert').filter({ hasText: 'attention' });
const storedStudio = (page: Page) =>
  page.evaluate(() => JSON.parse(window.localStorage.getItem('studio-draft') ?? 'null'));

async function loadSample(page: Page) {
  await page.goto('/studio');
  await page.getByRole('button', { name: 'Load a sample studio' }).click();
  await expect(page.getByRole('heading', { name: 'Profile strength' })).toBeVisible();
}

test('Profile starts empty and leads into Creator Studio, which keeps the Profile tab selected', async ({
  page,
}) => {
  await page.goto('/profile');
  await expect(
    page.getByRole('heading', { name: 'You have not started your profile' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Open Creator Studio' }).click();
  await expect(page).toHaveURL('/studio');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Creator Studio');
  await expect(page.getByRole('note')).toContainText('Nothing is published, uploaded or sent');
  await expect(page.getByRole('heading', { name: 'Your studio is empty' })).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Profile' }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('button', { name: /publish|upload|save to/i })).toHaveCount(0);
});

test('building a profile from nothing: needed steps, several disciplines, and the visitor preview', async ({
  page,
}) => {
  await page.goto('/studio');
  await page.getByRole('link', { name: 'Start your profile' }).click();
  await expect(page).toHaveURL('/studio/profile');
  const needed = page.getByRole('note', { name: 'Needed before your profile can be shown' });
  await expect(needed.getByRole('listitem')).toHaveCount(2);

  await page.getByLabel('Name you work under').fill('Amara Okafor');
  await page.getByLabel('Headline (optional)').fill('Actor and vocalist');
  await page.getByLabel('City (optional)').fill('London');
  await page.getByRole('checkbox', { name: 'Actor' }).check();
  await page.getByRole('checkbox', { name: 'Vocalist' }).check();
  await expect(needed).toHaveCount(0);
  const primary = page.getByRole('group', { name: 'Primary discipline' });
  await expect(primary.getByRole('radio', { name: 'Actor' })).toBeChecked();
  await primary.getByRole('radio', { name: 'Vocalist' }).check();
  await page.getByRole('textbox', { name: 'Skills' }).fill('Stage combat');
  await page.getByRole('textbox', { name: 'Skills' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Remove Stage combat' })).toBeVisible();

  // The draft is on this device: it survives a reload.
  await page.reload();
  await expect(page.getByLabel('Name you work under')).toHaveValue('Amara Okafor');
  await expect(page.getByRole('checkbox', { name: 'Vocalist' })).toBeChecked();

  await page
    .getByRole('navigation', { name: 'Creator Studio' })
    .getByRole('link', { name: 'Overview' })
    .click();
  const strength = page.getByRole('region', { name: 'Profile strength' });
  await expect(strength).toContainText('43%');
  await strength.getByRole('link', { name: /as a visitor would/ }).click();
  await expect(page).toHaveURL('/profile');
  const profile = page.getByRole('article', { name: 'Amara Okafor' });
  await expect(profile.getByRole('note')).toContainText('is not published');
  await expect(profile.getByRole('list', { name: 'Disciplines' }).getByRole('listitem')).toHaveText(
    ['Vocalist · primary', 'Actor'],
  );
  await expect(profile).toContainText('Actor and vocalist · London');
});

test('the sample studio: every section filled, with visibility under the member’s control', async ({
  page,
}) => {
  await loadSample(page);
  await expect(page.getByText('Sample studio. Lena Park is fictional.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Profile strength' })).toContainText('100%');
  const visibility = page.getByRole('region', { name: 'Who can see your work' });
  await expect(visibility.getByRole('definition')).toContainText([
    '2 items',
    '4 items',
    '1 item',
    '1 item',
  ]);

  // Portfolio: a private item stays out of the preview until the member makes it public.
  await page
    .getByRole('region', { name: 'Your studio' })
    .getByRole('link', { name: 'Portfolio' })
    .click();
  await expect(page.getByLabel('Who can see Headshot, studio')).toHaveValue('private');
  await page.goto('/profile');
  const profile = page.getByRole('article', { name: 'Lena Park' });
  await expect(profile.getByRole('img')).toHaveCount(1);
  await expect(profile).toContainText('3 more items are shared with members only or on request.');
  await expect(profile).not.toContainText('Headshot, studio');
  await expect(profile).not.toContainText('Table read');
  await expect(profile).not.toContainText('ferry worker');

  await page.goto('/studio/portfolio');
  await page.getByLabel('Who can see Headshot, studio').selectOption('public');
  await expect(page.getByRole('status')).toHaveText('Headshot, studio is now Public.');
  await page.goto('/profile');
  await expect(
    profile.getByRole('img', { name: 'Portrait against a plain grey background' }),
  ).toBeVisible();
});

test('adding a portfolio item: errors first, private by default, kept after a reload', async ({
  page,
}) => {
  await page.goto('/studio/portfolio');
  await expect(page.getByText(/No portfolio items yet/)).toBeVisible();
  await page.getByRole('button', { name: 'Add item' }).click();
  const summary = errorSummary(page);
  await expect(summary.getByRole('heading')).toHaveText('3 things need attention');
  await expect(summary).toBeFocused();
  await summary.getByRole('link', { name: 'Give this item a title.' }).click();
  await expect(page.getByLabel('Title')).toBeFocused();

  await page.getByLabel('Title').fill('Showreel 2026');
  await page.getByLabel('Type').selectOption('video');
  await page.getByLabel('What it shows').fill('Two scenes from a short drama');
  await page.getByLabel(/I made this/).check();
  await page.getByRole('button', { name: 'Add item' }).click();
  await expect(page.getByRole('status')).toHaveText('Showreel 2026 added as Only me.');
  await expect(errorSummary(page)).toHaveCount(0);

  await page.reload();
  await expect(page.getByLabel('Who can see Showreel 2026')).toHaveValue('private');
  expect((await storedStudio(page)).portfolio).toEqual([
    {
      id: 'item-1',
      title: 'Showreel 2026',
      kind: 'video',
      description: 'Two scenes from a short drama',
      visibility: 'private',
    },
  ]);
  await page.getByRole('button', { name: 'Remove Showreel 2026' }).click();
  await expect(page.getByText(/No portfolio items yet/)).toBeVisible();
  expect(await storedStudio(page)).toBeNull();
});

test('written works stay the member’s own, are never public, and credits are added in order', async ({
  page,
}) => {
  await loadSample(page);
  await page.goto('/studio/works');
  await expect(page.getByText('Your work stays yours.')).toBeVisible();
  await expect(page.getByLabel('Who can see Salt Road').getByRole('option')).toHaveText([
    'Only me',
    'On request',
    'Members',
  ]);
  await page.getByLabel('Title').fill('Night Bus');
  await page.getByLabel(/I wrote or made this work/).check();
  await page.getByRole('button', { name: 'Add work' }).click();
  await expect(page.getByRole('status')).toHaveText('Night Bus added as Only me.');

  await page.goto('/studio/credits');
  await page.getByLabel('Production title').fill('Night Bus');
  await page.getByLabel('Your role').fill('Writer');
  await page.getByLabel('Year').fill('1850');
  await page.getByRole('button', { name: 'Add credit' }).click();
  await expect(errorSummary(page)).toContainText('Enter a year between 1900 and');
  await page.getByLabel('Year').fill('2025');
  await page.getByRole('button', { name: 'Add credit' }).click();
  const credits = page.getByRole('region', { name: 'Your credits' }).getByRole('listitem');
  await expect(credits).toHaveCount(3);
  await expect(credits.nth(1)).toContainText('Night Bus');
});

test('editing a studio makes no request that could send it anywhere', async ({ page }) => {
  await loadSample(page);
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/studio/profile');
  await page.getByLabel('Name you work under').fill('Someone Else');
  await page.goto('/studio/portfolio');
  await page.getByLabel('Who can see Headshot, studio').selectOption('members');
  await page.goto('/profile');
  await expect(page.getByRole('article', { name: 'Someone Else' })).toBeVisible();
  expect(writes).toEqual([]);
});

test('clearing the studio removes it from this device', async ({ page }) => {
  await loadSample(page);
  await page.getByRole('button', { name: 'Clear studio' }).click();
  await page.getByRole('button', { name: 'Yes, clear everything' }).click();
  await expect(page.getByRole('heading', { name: 'Your studio is empty' })).toBeVisible();
  expect(await storedStudio(page)).toBeNull();
  await page.goto('/profile');
  await expect(
    page.getByRole('heading', { name: 'You have not started your profile' }),
  ).toBeVisible();
});

test('the sample endpoint is proxied on this site', async ({ request }) => {
  const response = await request.get('/api/studio/sample');
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
  expect(body.studio.sample).toBe(true);
});

const STUDIO_PAGES = [
  '/studio',
  '/studio/profile',
  '/studio/credits',
  '/studio/portfolio',
  '/studio/works',
];

for (const colorScheme of ['light', 'dark'] as const) {
  test(`Creator Studio and the profile preview pass WCAG 2.2 AA (${colorScheme} mode)`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    // Empty states first.
    for (const path of [...STUDIO_PAGES, '/profile']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
    // Forms with errors showing.
    await page.goto('/studio/works');
    await page.getByRole('button', { name: 'Add work' }).click();
    await expect(errorSummary(page)).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await page.goto('/studio/credits');
    await page.getByRole('button', { name: 'Add credit' }).click();
    await expect(errorSummary(page)).toBeVisible();
    await expectNoAccessibilityViolations(page);
    // Then every page filled in.
    await loadSample(page);
    for (const path of [...STUDIO_PAGES, '/profile']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test.describe('phone width', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the studio fits without horizontal scrolling, with 44px-plus controls', async ({
    page,
  }) => {
    await loadSample(page);
    for (const path of [...STUDIO_PAGES, '/profile']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      );
    }
    await page.goto('/studio/portfolio');
    for (const control of [
      page.getByRole('button', { name: 'Add item' }),
      page.getByLabel('Title'),
      page.getByLabel('Who can see Headshot, studio'),
      page.getByRole('button', { name: 'Remove Headshot, studio' }),
      page.getByLabel(/I made this/).locator('xpath=ancestor::label'),
      page
        .getByRole('navigation', { name: 'Creator Studio' })
        .getByRole('link', { name: 'Credits' }),
    ]) {
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await page.goto('/studio/profile');
    for (const control of [
      page.getByRole('button', { name: 'Remove Adaptation' }),
      page.getByRole('checkbox', { name: 'Gaffer' }).locator('xpath=ancestor::label'),
    ]) {
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('at 320px wide nothing scrolls sideways', async ({ page }) => {
    await loadSample(page);
    await page.setViewportSize({ width: 320, height: 700 });
    for (const path of [...STUDIO_PAGES, '/profile']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
    }
  });
});
