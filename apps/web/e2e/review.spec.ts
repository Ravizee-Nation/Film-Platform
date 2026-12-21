import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const main = (page: Page) => page.getByRole('main');
const board = '/workspace/org-harbor-lane/listings/opp-salt-road-mara/applicants';

test('applicants can be read by stage and opened, and nothing can be decided or sent', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/workspace/org-harbor-lane/listings');
  await page.getByRole('link', { name: /Review applicants for Lead role/ }).click();
  await expect(page).toHaveURL(board);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Applicants: Lead role');
  await expect(page.getByRole('link', { name: 'All (24)' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('list', { name: 'Applicants' }).locator('li.row')).toHaveCount(24);

  await page.getByRole('link', { name: 'Shortlisted (4)' }).click();
  await expect(page).toHaveURL(`${board}?filter=shortlisted`);
  const rows = page.getByRole('list', { name: 'Applicants' }).locator('li.row');
  await expect(rows).toHaveCount(4);

  await rows.first().getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`${board}/apl-\\d+$`));
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Application:');
  await expect(page.getByRole('heading', { name: 'What they sent' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Terms that apply to this work' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Team notes' }).getByRole('listitem')).toHaveCount(2);
  await expect(main(page).locator('button, input, textarea, select')).toHaveCount(0);

  await page.getByRole('link', { name: /^Applicants: Lead role/ }).click();
  await expect(page).toHaveURL(board);
  // An unknown stage falls back to everyone instead of failing.
  await page.goto(`${board}?filter=hired`);
  await expect(page.getByRole('link', { name: 'All (24)' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(sent).toEqual([]);
});

test('an applicant with a public profile links to it; the viewpoint is kept between pages', async ({
  page,
}) => {
  await page.goto(`${board}?as=reviewer`);
  await expect(main(page).getByRole('note').last()).toContainText(
    'A Reviewer seat reads applications',
  );
  await page.getByRole('link', { name: 'Amara Okafor' }).click();
  await expect(page).toHaveURL(new RegExp(`${board}/apl-\\d+\\?as=reviewer$`));
  await page.getByRole('link', { name: 'See their public profile' }).click();
  await expect(page).toHaveURL('/people/mem-amara');
});

test('another organization’s listing, an unknown applicant and a draft’s applicants are "not found"', async ({
  page,
}) => {
  for (const path of [
    '/workspace/org-asante-films/listings/opp-salt-road-mara/applicants',
    '/workspace/org-northlight/listings/opp-northlight-2ad/applicants',
    `${board}/apl-999`,
    '/workspace/org-harbor-lane/listings/lst-harbor-series-three/applicants/apl-1',
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
  }
  await page.goto('/workspace/org-harbor-lane/listings/lst-harbor-series-three/applicants');
  await expect(page.getByRole('heading', { name: 'This listing is not published' })).toBeVisible();
});

test('a listing is written as a draft on this device and never sent', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/workspace/org-harbor-lane/listings');
  await page.getByRole('link', { name: 'Write a listing' }).click();
  await expect(page).toHaveURL('/workspace/org-harbor-lane/listings/new');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('New listing');
  const form = page.getByRole('form', { name: 'New listing' });
  await expect(form.getByRole('note').first()).toContainText('Nothing is sent to the agency');

  await form.getByRole('button', { name: 'Check this listing' }).click();
  const summary = page.getByRole('alert').filter({ hasText: 'attention' });
  await expect(summary.getByRole('heading')).toHaveText('9 things need attention');
  await expect(summary).toBeFocused();
  await summary.getByRole('link', { name: /^Title:/ }).click();
  await expect(form.getByLabel('Title')).toBeFocused();

  await form.getByLabel('Title').fill('Supporting cast for a returning drama');
  await form.getByLabel('Type of listing').selectOption('casting_call');
  await form.getByLabel('Summary').fill('Three supporting roles in a returning drama.');
  await form
    .getByLabel('Description')
    .fill('A returning drama needs three supporting actors for series three.');
  await form.getByLabel('Location').fill('Liverpool');
  await form.getByLabel('How the work is done').selectOption('on_site');
  await form.getByLabel('Dates').fill('Six weeks from March 2027');
  await form.getByLabel('Pay', { exact: true }).selectOption('unpaid');
  await form.getByLabel('Self-tape').check();
  await form.getByLabel('Harbor Lane Casting accepts these terms').check();
  await form.getByRole('button', { name: 'Check this listing' }).click();
  await expect(summary.getByRole('heading')).toHaveText('One thing needs attention');
  await expect(summary.getByRole('link')).toContainText('instead of pay');
  await form.getByLabel('Pay', { exact: true }).selectOption('paid');
  await form.getByRole('button', { name: 'Check this listing' }).click();
  await expect(
    page.getByRole('heading', { name: 'This listing is complete. Nothing has been sent.' }),
  ).toBeVisible();

  // The draft survives a reload, in this browser only.
  await page.reload();
  await expect(page.getByRole('form', { name: 'New listing' }).getByLabel('Title')).toHaveValue(
    'Supporting cast for a returning drama',
  );
  await expect(page.getByText('We restored the draft you started in this browser.')).toBeVisible();
  // It is not in the organization's listings: nothing was sent anywhere.
  await page.goto('/workspace/org-harbor-lane/listings');
  await expect(
    page.getByText('Supporting cast for a returning drama', { exact: true }),
  ).toHaveCount(0);
  expect(sent).toEqual([]);
});

test('a seat that cannot write listings is told so; an unverified organization must wait', async ({
  page,
}) => {
  await page.goto('/workspace/org-harbor-lane/listings?as=reviewer');
  await expect(page.getByRole('link', { name: 'Write a listing' })).toHaveCount(0);
  await page.goto('/workspace/org-harbor-lane/listings/new?as=reviewer');
  await expect(
    page.getByRole('heading', { name: 'Your seat cannot see the listing editor' }),
  ).toBeVisible();
  await expect(page.getByRole('form')).toHaveCount(0);

  await page.goto('/workspace/org-asante-films/listings/new?as=owner');
  const form = page.getByRole('form', { name: 'New listing' });
  await expect(form).toBeVisible();
  await expect(form.getByLabel('Asante Films accepts these terms')).toBeVisible();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`review and editor pages pass the accessibility scan in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    for (const path of [
      board,
      `${board}?filter=declined`,
      `${board}/apl-11`,
      '/workspace/org-harbor-lane/listings',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
    await page.goto('/workspace/org-harbor-lane/listings/new');
    await page.getByRole('button', { name: 'Check this listing' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'attention' })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });
}

test('review and editor pages fit a 320px-wide phone without scrolling sideways', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of [board, `${board}/apl-11`, '/workspace/org-harbor-lane/listings/new']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
