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
const stored = (page: Page, key: string) =>
  page.evaluate((k) => JSON.parse(window.localStorage.getItem(k) ?? 'null'), key);

test('welcome explains the platform and leads into setup', async ({ page }) => {
  await page.goto('/welcome');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'A professional network for the entertainment industry',
  );
  await expect(page.getByRole('note')).toContainText('Accounts are not open yet');
  await expectNoAccessibilityViolations(page);
  await page.getByRole('link', { name: 'Set up your profile' }).click();
  await expect(page).toHaveURL('/onboarding/intent');
});

for (const path of ['/sign-up', '/sign-in']) {
  test(`${path} collects nothing and says accounts are not open`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByText('Accounts are not open yet.')).toBeVisible();
    await expect(page.locator('main input, main form, main button')).toHaveCount(0);
    await expectNoAccessibilityViolations(page);
  });
}

test('a deep link to a later step goes back to the first unanswered one', async ({ page }) => {
  await page.goto('/onboarding/privacy');
  await expect(page).toHaveURL('/onboarding/intent');
  await page.goto('/onboarding');
  await expect(page).toHaveURL('/onboarding/intent');
});

test('an unknown step is a not-found page', async ({ page }) => {
  const response = await page.goto('/onboarding/payment');
  expect(response?.status()).toBe(404);
});

test('setting up from nothing: six steps, required answers, and a profile at the end', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
  });

  await page.goto('/profile');
  await page.getByRole('link', { name: 'Set up your profile' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What brings you here?');
  await expect(page.getByText('Step 1 of 6')).toBeVisible();

  // Required: a reason.
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(errorSummary(page)).toBeFocused();
  await expectNoAccessibilityViolations(page);
  await page.getByRole('checkbox', { name: /Find work and opportunities/ }).check();
  await page.getByRole('checkbox', { name: /Showcase my work/ }).check();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Required: a discipline. Several are allowed.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What do you do?');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(errorSummary(page)).toContainText('Choose at least one discipline');
  await page.getByRole('checkbox', { name: 'Actor', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Vocalist' }).check();
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Continue' }).click();

  // Optional steps.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'What would you like to hear about?',
  );
  await page.getByRole('checkbox', { name: 'Casting' }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Step 4 of 6')).toBeVisible();
  await page.getByLabel('City (optional)').fill('Lagos');
  await page.getByRole('button', { name: 'Continue' }).click();

  // Required: a name. An error on an earlier step must not carry over to this one.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How should we show you?');
  await expect(errorSummary(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(errorSummary(page)).toContainText('Add the name you work under.');
  await page.getByLabel('Name you work under').fill('Ada Reyes');
  await page.getByRole('button', { name: 'Continue' }).click();

  // Required: the privacy acknowledgement.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Your privacy and notifications',
  );
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(errorSummary(page)).toContainText('Confirm that you have read');
  await page.getByRole('checkbox', { name: 'I have read how my information is shown' }).check();
  await page.getByRole('button', { name: 'Finish' }).click();

  await expect(page).toHaveURL('/onboarding/done');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You are set up');
  await expect(page.getByText('Actor, Vocalist')).toBeVisible();
  await expectNoAccessibilityViolations(page);

  // The answers are the Creator Studio draft, kept in this browser.
  const studio = await stored(page, 'studio-draft');
  expect(studio).toMatchObject({
    name: 'Ada Reyes',
    location: 'Lagos',
    disciplines: ['actor', 'vocalist'],
    primaryDiscipline: 'actor',
  });
  expect(await stored(page, 'onboarding-draft')).toMatchObject({
    intents: ['find_work', 'showcase'],
    interests: ['casting'],
    privacyAcknowledged: true,
    finished: true,
  });

  // They survive a reload, and the profile preview now shows them.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You are set up');
  await page.getByRole('link', { name: 'See your profile as a visitor would' }).click();
  await expect(page).toHaveURL('/profile');
  await expect(page.getByRole('heading', { name: 'Ada Reyes' })).toBeVisible();

  // Nothing left the device.
  expect(sent).toEqual([]);
});

test('setup works in dark mode on a narrow phone', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/onboarding/intent');
  await page.getByRole('checkbox', { name: /Find talent or crew/ }).check();
  await expect(page.getByText(/investor access are not available yet/)).toBeVisible();
  await expectNoAccessibilityViolations(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
