import { test as base, expect, type Page } from '@playwright/test';
import { FUNDS, filterFunds, type MockFund } from './funds';

export type MockOptions = {
  funds?: MockFund[];
  delayMs?: number;
  forceStatus?: number;
  forceEmpty?: boolean;
};

// Intercept the funds endpoint in-browser (before Vite's /api proxy) so data is
// deterministic and the real Express server is never needed. The frontend sends
// the trimmed term, so the handler receives e.g. "otc" even when the input shows
// "otc ".
export async function installFundsRoute(page: Page, options: MockOptions = {}): Promise<void> {
  const { funds = FUNDS, delayMs = 0, forceStatus, forceEmpty } = options;

  await page.route('**/api/v1/funds*', async (route) => {
    const term = new URL(route.request().url()).searchParams.get('term');

    if (delayMs) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    if (forceStatus && forceStatus >= 400) {
      await route.fulfill({ status: forceStatus, contentType: 'application/json', body: '{}' });
      return;
    }

    const body = forceEmpty ? [] : filterFunds(funds, term);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });
}

// Every test gets the default deterministic 200 route automatically. Negative-path
// tests can page.unroute('**/api/v1/funds*') and reinstall with options.
export const test = base.extend<{ fundsRoute: void }>({
  fundsRoute: [
    async ({ page }, use) => {
      await installFundsRoute(page);
      await use();
    },
    { auto: true },
  ],
});

export { expect };
