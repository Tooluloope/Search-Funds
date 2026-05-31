import { type Page } from '@playwright/test';
import { FUNDS, MANY_FUNDS, filterFunds } from './fixtures/funds';
import { expect, installFundsRoute, test } from './fixtures/test';

function controls(page: Page) {
  return {
    input: page.getByRole('combobox', { name: 'Search for securities' }),
    listbox: page.getByRole('listbox'),
    options: page.getByRole('option'),
    clear: page.locator('.fund-search__clear'),
    header: page.locator('.fund-search__row--header'),
    loading: page.getByText('Loading securities'),
    focusedOption: page.locator('.fund-search__row--option:focus'),
  };
}

const AP_COUNT = filterFunds(FUNDS, 'ap').length;
const OTC_COUNT = filterFunds(FUNDS, 'otc').length;
const OTC_B_COUNT = filterFunds(FUNDS, 'otc b').length;

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  // Sanity: the real component is mounted and reachable.
  await expect(controls(page).input).toBeVisible();
});

test('1. basic search flow renders columns, rows and bolded matches', async ({ page }) => {
  const { input, listbox, options, header } = controls(page);

  await input.fill('ap');

  await expect(listbox).toBeVisible();
  await expect(header).toContainText('Name');
  await expect(header).toContainText('Ticker');
  await expect(header).toContainText('Exchange');
  await expect(options).toHaveCount(AP_COUNT);
  await expect(options.first().locator('mark').first()).toHaveText(/ap/i);
});

test('2. dropdown opens only at the minimum query length', async ({ page }) => {
  const { input, listbox } = controls(page);

  await input.fill('a');
  await expect(listbox).toBeHidden();
  await expect(input).toHaveAttribute('aria-expanded', 'false');

  await input.fill('ap');
  await expect(listbox).toBeVisible();
  await expect(input).toHaveAttribute('aria-expanded', 'true');
});

test('3. clear button empties the input and closes the dropdown', async ({ page }) => {
  const { input, listbox, clear } = controls(page);

  await input.fill('ap');
  await expect(clear).toBeVisible();

  await clear.click();

  await expect(input).toHaveValue('');
  await expect(listbox).toBeHidden();
  await expect(clear).toBeHidden();
  await expect(input).toBeFocused();
});

test('4. Escape closes, preserves the input, and Enter reopens the same results', async ({
  page,
}) => {
  const { input, listbox, options } = controls(page);

  await input.fill('ap');
  await expect(options.first()).toBeVisible();
  const firstName = await options.first().locator('span').first().innerText();

  await input.press('Escape');
  await expect(listbox).toBeHidden();
  await expect(input).toHaveValue('ap');

  await input.press('Enter');
  await expect(listbox).toBeVisible();
  await expect(options.first().locator('span').first()).toHaveText(firstName);
});

test('5. refocus after Escape does not auto-open, but a click reopens', async ({ page }) => {
  const { input, listbox, options } = controls(page);

  await input.fill('ap');
  await expect(options.first()).toBeVisible();
  const firstName = await options.first().locator('span').first().innerText();

  await input.press('Escape');
  await expect(listbox).toBeHidden();

  // Blur then programmatically refocus (mimics tabbing away and back) — focus
  // alone must not reopen the dismissed dropdown.
  await input.blur();
  await input.focus();
  await expect(listbox).toBeHidden();

  // A pointer click on the field reopens with the same content.
  await input.click();
  await expect(listbox).toBeVisible();
  await expect(options.first().locator('span').first()).toHaveText(firstName);
});

test('6. clicking outside closes the dropdown; clicking the field reopens it', async ({
  page,
}) => {
  const { input, listbox, options } = controls(page);

  await input.fill('ap');
  await expect(options.first()).toBeVisible();
  const firstName = await options.first().locator('span').first().innerText();

  // Click the page background, away from the search widget.
  await page.locator('.demo-shell').click({ position: { x: 5, y: 5 } });
  await expect(listbox).toBeHidden();
  await expect(input).toHaveValue('ap');

  await input.click();
  await expect(listbox).toBeVisible();
  await expect(options.first().locator('span').first()).toHaveText(firstName);
});

test('7. whitespace edits reuse results and never get stuck loading', async ({ page }) => {
  const { input, listbox, options, loading } = controls(page);

  await input.click();

  await input.pressSequentially('otc');
  await expect(listbox).toBeVisible();
  await expect(options).toHaveCount(OTC_COUNT);
  await expect(loading).toBeHidden();

  // trailing space -> trimmed value unchanged -> cached results stay, no loading flash
  await input.pressSequentially(' ');
  await expect(input).toHaveValue('otc ');
  await expect(options).toHaveCount(OTC_COUNT);
  await expect(loading).toBeHidden();

  // 'otc b' -> a narrower result set
  await input.pressSequentially('b');
  await expect(input).toHaveValue('otc b');
  await expect(options).toHaveCount(OTC_B_COUNT);
  await expect(loading).toBeHidden();

  // back to 'otc ' -> the 'otc' results return
  await input.press('Backspace');
  await expect(input).toHaveValue('otc ');
  await expect(options).toHaveCount(OTC_COUNT);
  await expect(loading).toBeHidden();

  // back to 'otc' -> still showing results, not stuck loading
  await input.press('Backspace');
  await expect(input).toHaveValue('otc');
  await expect(options).toHaveCount(OTC_COUNT);
  await expect(loading).toBeHidden();
});

test('8. keyboard navigation wraps, scrolls into view, and Enter selects', async ({ page }) => {
  const { input, listbox, options } = controls(page);

  await input.fill('ap');
  await expect(options.first()).toBeVisible();
  await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');

  // ArrowDown highlights the next row.
  await input.press('ArrowDown');
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');

  // Back to the first row, then ArrowUp wraps to the last (and scrolls it in).
  await input.press('ArrowUp');
  await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');

  await input.press('ArrowUp');
  const last = options.nth(AP_COUNT - 1);
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(last).toBeInViewport();

  // ArrowDown from the last row wraps back to the first (and scrolls it in).
  await input.press('ArrowDown');
  await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
  await expect(options.nth(0)).toBeInViewport();

  // Enter selects the highlighted (first) row.
  const firstName = await options.nth(0).locator('span').first().innerText();
  await input.press('Enter');
  await expect(input).toHaveValue(firstName);
  await expect(listbox).toBeHidden();
});

test('9. mouse selection fills the input, closes the dropdown, and keeps focus', async ({
  page,
}) => {
  const { input, listbox, options } = controls(page);

  await input.fill('ap');
  await expect(options.first()).toBeVisible();

  const target = options.nth(2);
  const name = await target.locator('span').first().innerText();
  await target.click();

  await expect(input).toHaveValue(name);
  await expect(listbox).toBeHidden();
  await expect(input).toBeFocused();
});

// Runs on chromium, firefox AND webkit via the project matrix. It guards the
// onMouseDown.preventDefault() in FundSearch: without it the input would blur
// before the click registers (notably in WebKit/Firefox), losing the selection.
test('10. mouse selection preserves focus across browsers', async ({ page }) => {
  const { input, listbox, options } = controls(page);

  await input.fill('ap');
  await expect(options.first()).toBeVisible();

  const target = options.nth(1);
  const name = await target.locator('span').first().innerText();
  await target.click();

  await expect(input).toHaveValue(name);
  await expect(input).toBeFocused();
  await expect(listbox).toBeHidden();
});

test('11. Tab moves focus out of the combobox, never into a result option', async ({ page }) => {
  const { input, options, focusedOption } = controls(page);

  await input.fill('ap');
  await expect(options.first()).toBeVisible();

  // Result options are explicitly excluded from the tab order on every engine.
  const count = await options.count();
  for (let i = 0; i < count; i += 1) {
    await expect(options.nth(i)).toHaveAttribute('tabindex', '-1');
  }

  // Tab moves focus off the combobox input and never onto a result option. Where it
  // lands next is engine-specific (the clear button in Chromium/WebKit, or out of the
  // widget in Firefox, which skips buttons in the macOS tab ring), but never an option.
  await input.press('Tab');
  await expect(input).not.toBeFocused();
  await expect(focusedOption).toHaveCount(0);
});

test('caps results at the limit and shows the truncation footer', async ({ page }) => {
  await page.unroute('**/api/v1/funds*');
  await installFundsRoute(page, { funds: MANY_FUNDS });

  const { input, options } = controls(page);
  await input.fill('at');

  await expect(options).toHaveCount(50);
  await expect(page.getByText(/Showing first 50 of 60 matches/i)).toBeVisible();
});

test('shows the empty-state message when nothing matches', async ({ page }) => {
  await page.unroute('**/api/v1/funds*');
  await installFundsRoute(page, { forceEmpty: true });

  const { input } = controls(page);
  await input.fill('zz');

  await expect(page.getByText('No matching securities')).toBeVisible();
});

test('shows the error message when the request fails', async ({ page }) => {
  await page.unroute('**/api/v1/funds*');
  await installFundsRoute(page, { forceStatus: 500 });

  const { input } = controls(page);
  await input.fill('ap');

  await expect(page.getByText('Unable to load securities')).toBeVisible();
});
