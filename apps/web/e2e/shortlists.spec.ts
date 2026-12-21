import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const main = (page: Page) => page.getByRole('main');
const lists = '/workspace/org-harbor-lane/shortlists';
const talent = '/workspace/org-harbor-lane/talent';

test('shortlists can be read and opened, lead to the application, and nothing can be changed', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/workspace/org-harbor-lane');
  await page
    .getByRole('navigation', { name: 'Workspace sections' })
    .getByRole('link', { name: 'Shortlists' })
    .click();
  await expect(page).toHaveURL(lists);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Harbor Lane Casting: Shortlists',
  );
  await expect(page).toHaveTitle(/Harbor Lane Casting: Shortlists/);
  const rows = page.getByRole('list', { name: 'Shortlists' }).locator('li.row');
  await expect(rows).toHaveCount(5);
  await expect(main(page).getByRole('note').last()).toContainText('private to this organization');

  // A list made from a listing holds exactly the people the review board shows as shortlisted.
  await rows.filter({ hasText: 'Lead role' }).getByRole('link').click();
  await expect(page).toHaveURL(`${lists}/sl-opp-salt-road-mara`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Shortlist:');
  const people = page.getByRole('list', { name: 'People on this shortlist' }).locator('li.row');
  await expect(people).toHaveCount(4);
  await expect(main(page).locator('button, input, textarea, select')).toHaveCount(0);
  await people
    .first()
    .getByRole('link', { name: /^Application/ })
    .click();
  await expect(page).toHaveURL(
    /\/workspace\/org-harbor-lane\/listings\/opp-salt-road-mara\/applicants\/apl-\d+$/,
  );
  await expect(main(page).getByText('Shortlisted').first()).toBeVisible();

  // A list saved from talent search holds public profiles, with no application behind them.
  await page.goto(`${lists}/sl-harbor-new-voices`);
  const saved = page.getByRole('list', { name: 'People on this shortlist' });
  await expect(saved.locator('li.row')).toHaveCount(4);
  await expect(saved.getByRole('link', { name: /^Application/ })).toHaveCount(0);
  await saved
    .getByRole('link', { name: /^Public profile/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/people\/mem-/);
  expect(sent).toEqual([]);
});

test('another organization’s shortlist, an unknown one and a seatless organization are all "not found"', async ({
  page,
}) => {
  for (const path of [
    '/workspace/org-asante-films/shortlists/sl-harbor-new-voices',
    `${lists}/sl-nope`,
    '/workspace/org-northlight/shortlists',
    '/workspace/org-northlight/talent',
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
  }
  // Each organization sees only its own lists.
  await page.goto('/workspace/org-asante-films/shortlists');
  await expect(page.getByRole('list', { name: 'Shortlists' }).locator('li.row')).toHaveCount(1);
  await expect(main(page).getByText('New voices to watch')).toHaveCount(0);
});

test('talent search finds public profiles, keeps the search in the address and saves nothing', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
  });
  await page.goto(talent);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Harbor Lane Casting: Talent search',
  );
  const results = page.getByRole('list', { name: 'Talent search results' });
  await expect(results.locator('li.row')).toHaveCount(8);
  await page.getByRole('link', { name: 'Next results' }).click();
  await expect(page).toHaveURL(/\/talent\?cursor=/);
  await expect(results.locator('li.row').first()).toBeVisible();

  await page.goto(talent);
  await page.getByRole('searchbox').fill('Amara');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/\/talent\?q=Amara/);
  await expect(results.locator('li.row')).toHaveCount(1);
  await expect(results.getByText(/^On your shortlists:/)).toContainText('New voices to watch');
  await expect(main(page).getByRole('button', { name: /save|shortlist|message|add/i })).toHaveCount(
    0,
  );

  await page.getByRole('searchbox').fill('zzzz-nobody');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('heading', { name: 'No matches' })).toBeVisible();
  await page.getByRole('link', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(talent);

  await results.getByRole('link').first().click();
  await expect(page).toHaveURL(/\/people\/mem-/);
  expect(sent).toEqual([]);
});

test('a reviewer seat has no talent search: no results and no shortlist names reach the page', async ({
  page,
}) => {
  await page.goto('/workspace/org-harbor-lane?as=reviewer');
  const sections = page.getByRole('navigation', { name: 'Workspace sections' });
  await expect(sections.getByRole('link', { name: 'Shortlists' })).toBeVisible();
  await expect(sections.getByRole('link', { name: 'Talent search' })).toHaveCount(0);

  await page.goto(`${talent}?as=reviewer&q=Amara`);
  await expect(
    page.getByRole('heading', { name: 'Your seat does not include talent search' }),
  ).toBeVisible();
  await expect(page.getByRole('search')).toHaveCount(0);
  const served = await (await page.request.get(`${talent}?as=reviewer&q=Amara`)).text();
  expect(served).not.toContain('Amara Okafor');
  expect(served).not.toContain('New voices to watch');

  // The viewpoint is kept from the list into a shortlist.
  await page.goto(`${lists}?as=reviewer`);
  await page.getByRole('list', { name: 'Shortlists' }).getByRole('link').first().click();
  await expect(page).toHaveURL(/\/shortlists\/sl-[^?]+\?as=reviewer$/);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`shortlists and talent search are accessible in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of [lists, `${lists}/sl-harbor-new-voices`, talent, `${talent}?as=reviewer`]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('shortlists and talent search fit a 320px-wide phone without sideways scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of [lists, `${lists}/sl-opp-salt-road-mara`, talent]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
