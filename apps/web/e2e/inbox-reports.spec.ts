import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const main = (page: Page) => page.getByRole('main');
const inbox = '/workspace/org-harbor-lane/inbox';
const reports = '/workspace/org-harbor-lane/reports';

test('the organization inbox can be read by filter and opened, and nothing can be sent', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
  });
  await page.goto('/workspace/org-harbor-lane');
  await page
    .getByRole('navigation', { name: 'Workspace sections' })
    .getByRole('link', { name: 'Inbox' })
    .click();
  await expect(page).toHaveURL(inbox);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Harbor Lane Casting: Inbox');
  await expect(page).toHaveTitle(/Harbor Lane Casting: Inbox/);
  const rows = page.getByRole('list', { name: 'Conversations' }).locator('li.row');
  await expect(rows.first()).toBeVisible();
  const total = await rows.count();
  await expect(page.getByRole('link', { name: `All (${total})` })).toHaveAttribute(
    'aria-current',
    'page',
  );
  // What needs a reply comes first.
  await expect(rows.first().getByText('Needs a reply')).toBeVisible();

  await page.getByRole('link', { name: /^Requests \(2\)$/ }).click();
  await expect(page).toHaveURL(`${inbox}?filter=request_pending`);
  await expect(rows).toHaveCount(2);
  await rows.first().getByRole('link').click();
  await expect(page).toHaveURL(/\/inbox\/th-sl-harbor-new-voices-mem-/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Conversation with');
  await expect(main(page).getByText(/this first message is a request/)).toBeVisible();
  await expect(main(page).locator('button, input, textarea, select')).toHaveCount(0);

  // A conversation about an application leads to that application.
  await page.goto(`${inbox}?filter=needs_reply`);
  await rows.first().getByRole('link').click();
  await expect(
    main(page)
      .getByText(/, for Harbor Lane Casting/)
      .first(),
  ).toBeVisible();
  await page.getByRole('link', { name: /^Application to/ }).click();
  await expect(page).toHaveURL(/\/listings\/opp-[^/]+\/applicants\/apl-\d+$/);
  await expect(main(page).getByText('Shortlisted').first()).toBeVisible();

  // An unknown filter falls back to everything.
  await page.goto(`${inbox}?filter=archived`);
  await expect(page.getByRole('link', { name: `All (${total})` })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(sent).toEqual([]);
});

test('reports show the same numbers as the dashboard and lead to the applicants', async ({
  page,
}) => {
  await page.goto(reports);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Harbor Lane Casting: Reports');
  const table = page.getByRole('table');
  await expect(table.getByRole('row')).toHaveCount(6);
  const lead = table.getByRole('row', { name: /Lead role/ });
  await expect(lead.getByRole('cell').nth(1)).toHaveText('24');
  await expect(lead.getByRole('cell').nth(2)).toHaveText('9');
  await expect(lead.getByRole('cell').nth(4)).toHaveText('4');
  await expect(main(page).getByRole('note').last()).toContainText('never name an applicant');
  await expect(main(page).locator('button, input, textarea, select')).toHaveCount(0);
  await lead.getByRole('link').click();
  await expect(page).toHaveURL('/workspace/org-harbor-lane/listings/opp-salt-road-mara/applicants');
  await expect(page.getByRole('link', { name: 'All (24)' })).toBeVisible();
});

test('seats without the inbox or reports are told so, and the server sends them nothing', async ({
  page,
}) => {
  await page.goto('/workspace/org-harbor-lane?as=reviewer');
  const sections = page.getByRole('navigation', { name: 'Workspace sections' });
  await expect(sections.getByRole('link', { name: 'Inbox' })).toHaveCount(0);
  await expect(sections.getByRole('link', { name: 'Reports' })).toHaveCount(0);

  await page.goto(`${inbox}?as=reviewer`);
  await expect(
    page.getByRole('heading', { name: 'Your seat does not include the inbox' }),
  ).toBeVisible();
  const servedInbox = await (await page.request.get(`${inbox}?as=reviewer`)).text();
  expect(servedInbox).not.toContain('Handled by');
  expect(servedInbox).not.toContain('th-opp-');

  // A Recruiter has the inbox but not reports.
  await page.goto(`${reports}?as=recruiter`);
  await expect(
    page.getByRole('heading', { name: 'Your seat does not include reports' }),
  ).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  const servedReport = await (await page.request.get(`${reports}?as=recruiter`)).text();
  expect(servedReport).not.toContain('Applications received');

  // Opening a conversation directly as a Reviewer is the same as one that does not exist.
  await page.goto(`${inbox}?filter=needs_reply`);
  const href = await page
    .getByRole('list', { name: 'Conversations' })
    .getByRole('link')
    .first()
    .getAttribute('href');
  expect((await page.goto(`${href}?as=reviewer`))?.status()).toBe(404);
});

test('another organization’s conversation, unknown ones and seatless organizations are "not found"', async ({
  page,
}) => {
  await page.goto(`${inbox}?filter=needs_reply`);
  const href = await page
    .getByRole('list', { name: 'Conversations' })
    .getByRole('link')
    .first()
    .getAttribute('href');
  const id = href!.split('/').pop()!;
  for (const path of [
    `/workspace/org-asante-films/inbox/${id}?as=owner`,
    `${inbox}/th-nope`,
    '/workspace/org-northlight/inbox',
    '/workspace/org-northlight/reports',
  ]) {
    expect((await page.goto(path))?.status(), path).toBe(404);
  }
  // The person's real seat in this organization is Reviewer: no inbox, no reports.
  await page.goto('/workspace/org-asante-films/reports');
  await expect(
    page.getByRole('heading', { name: 'Your seat does not include reports' }),
  ).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the inbox and reports are accessible in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(`${inbox}?filter=needs_reply`);
    const first = await page
      .getByRole('list', { name: 'Conversations' })
      .getByRole('link')
      .first()
      .getAttribute('href');
    for (const path of [inbox, first!, reports, `${reports}?as=recruiter`]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('the inbox and reports fit a 320px-wide phone without the page scrolling sideways', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of [inbox, reports]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
