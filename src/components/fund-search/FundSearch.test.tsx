import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_FUNDS, MANY_FUNDS, OTC_B_FUNDS, OTC_FUNDS } from './__fixtures__/funds';
import { RESULT_LIMIT } from './constants';
import {
  deferred,
  flushSearch,
  jsonResponse,
  pressKey,
  renderFundSearch,
  setValue,
} from './test-utils';

// Component tests drive the real <FundSearch /> with fetch mocked and fake timers
// so the 200ms debounce is advanced deterministically. Interactions use fireEvent
// (userEvent hangs under fake timers here). The component is rendered without
// StrictMode (see test-utils) so effects run once.

describe('FundSearch (component + useFundAutocomplete)', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock = vi.fn().mockResolvedValue(jsonResponse(OTC_FUNDS));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function activeOptionIndex() {
    return screen
      .getAllByRole('option')
      .findIndex((option) => option.getAttribute('aria-selected') === 'true');
  }

  it('shows the placeholder and no dropdown initially', () => {
    const { input } = renderFundSearch();

    expect(input).toHaveValue('');
    expect(input).toHaveAttribute('placeholder', 'Search for securities');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
  });

  it('does not fetch or open for fewer than 2 trimmed characters', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'o');
    await flushSearch();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('fetches and opens results for 2+ characters', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/funds?term=otc');
    expect(options.signal).toBeInstanceOf(AbortSignal);

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(OTC_FUNDS.length);
  });

  it('sends the trimmed query to the API', async () => {
    const { input } = renderFundSearch();

    setValue(input, '  otc');
    await flushSearch();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/funds?term=otc');
  });

  it('reuses cached results for whitespace-only edits and refetches on content edits', async () => {
    // Per-term responses so we can verify which term each fetch used.
    fetchMock.mockImplementation(async (url: string) => {
      const term = new URL(url, 'http://localhost').searchParams.get('term');
      if (term === 'otc') return jsonResponse(OTC_FUNDS);
      if (term === 'otc b') return jsonResponse(OTC_B_FUNDS);
      return jsonResponse(EMPTY_FUNDS);
    });

    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('option')).toHaveLength(OTC_FUNDS.length);

    // 'otc' -> 'otc ' : trailing space, trimmed value unchanged -> cache reuse, no refetch.
    setValue(input, 'otc ');
    await flushSearch();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('option')).toHaveLength(OTC_FUNDS.length);

    // 'otc ' -> 'otc b' : content changed -> new fetch for 'otc b'.
    setValue(input, 'otc b');
    await flushSearch();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getAllByRole('option')).toHaveLength(OTC_B_FUNDS.length);

    // 'otc b' -> 'otc ' : trimmed 'otc' differs from previous 'otc b' -> refetches 'otc'.
    setValue(input, 'otc ');
    await flushSearch();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2][0]).toBe('/api/v1/funds?term=otc');
    expect(screen.getAllByRole('option')).toHaveLength(OTC_FUNDS.length);

    // 'otc ' -> 'otc' : trailing space removed, trimmed value unchanged -> cache reuse.
    setValue(input, 'otc');
    await flushSearch();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getAllByRole('option')).toHaveLength(OTC_FUNDS.length);
  });

  it('clears the input, results, active row and closes the dropdown', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(input).toHaveValue('');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
    expect(input).toHaveFocus();
  });

  it('renders the loading message while the request is in flight', async () => {
    const pending = deferred<Response>();
    fetchMock.mockReturnValue(pending.promise);

    const { input } = renderFundSearch();
    setValue(input, 'otc');
    await flushSearch();

    expect(screen.getByRole('status')).toHaveTextContent('Loading securities');
  });

  it('renders the empty message when no securities match', async () => {
    fetchMock.mockResolvedValue(jsonResponse(EMPTY_FUNDS));

    const { input } = renderFundSearch();
    setValue(input, 'zz');
    await flushSearch();

    expect(screen.getByRole('status')).toHaveTextContent('No matching securities');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('renders the error message when the request fails', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null, { ok: false, status: 500 }));

    const { input } = renderFundSearch();
    setValue(input, 'otc');
    await flushSearch();

    expect(screen.getByRole('status')).toHaveTextContent('Unable to load securities');
  });

  it('closes the dropdown on Escape but preserves the input value', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    pressKey(input, 'Escape');

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input).toHaveValue('otc');
  });

  it('does not reopen on focus alone after Escape', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    pressKey(input, 'Escape');

    fireEvent.focusOut(input, { relatedTarget: document.body });
    fireEvent.focusIn(input);

    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('reopens the cached dropdown on Enter after Escape', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    pressKey(input, 'Escape');
    expect(screen.queryByRole('listbox')).toBeNull();

    pressKey(input, 'Enter');

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(activeOptionIndex()).toBe(0);
  });

  it('reopens at the first option on ArrowDown after Escape', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    pressKey(input, 'Escape');

    pressKey(input, 'ArrowDown');

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(activeOptionIndex()).toBe(0);
  });

  it('reopens at the last option on ArrowUp after Escape', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    pressKey(input, 'Escape');

    pressKey(input, 'ArrowUp');

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(activeOptionIndex()).toBe(OTC_FUNDS.length - 1);
  });

  it('closes the dropdown on an outside pointer press without clearing the input', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.pointerDown(document.body);

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input).toHaveValue('otc');
  });

  it('closes the dropdown when focus leaves the widget (blur/Tab outside)', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.focusOut(input, { relatedTarget: document.body });

    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('selects a clicked result into the input and closes the dropdown', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();

    fireEvent.click(screen.getAllByRole('option')[0]);

    expect(input).toHaveValue(OTC_FUNDS[0].name);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('keeps focus on the input after a mouse selection', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();

    fireEvent.click(screen.getAllByRole('option')[1]);

    expect(input).toHaveFocus();
  });

  it('renders result buttons with tabIndex -1', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();

    for (const option of screen.getAllByRole('option')) {
      expect(option).toHaveAttribute('tabindex', '-1');
    }
  });

  it('updates the active row on hover', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();

    fireEvent.mouseEnter(screen.getAllByRole('option')[2]);

    expect(activeOptionIndex()).toBe(2);
  });

  it('moves the active row with ArrowDown and ArrowUp', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    expect(activeOptionIndex()).toBe(0);

    pressKey(input, 'ArrowDown');
    expect(activeOptionIndex()).toBe(1);

    pressKey(input, 'ArrowDown');
    expect(activeOptionIndex()).toBe(2);

    pressKey(input, 'ArrowUp');
    expect(activeOptionIndex()).toBe(1);
  });

  it('wraps ArrowUp from the first option to the last', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();
    expect(activeOptionIndex()).toBe(0);

    pressKey(input, 'ArrowUp');

    expect(activeOptionIndex()).toBe(OTC_FUNDS.length - 1);
  });

  it('wraps ArrowDown from the last option to the first', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();

    // Navigate to the last option, then one more ArrowDown wraps to the first.
    pressKey(input, 'ArrowUp'); // wraps to last
    expect(activeOptionIndex()).toBe(OTC_FUNDS.length - 1);

    pressKey(input, 'ArrowDown');
    expect(activeOptionIndex()).toBe(0);
  });

  it('selects the active option on Enter when the dropdown is open', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();

    pressKey(input, 'ArrowDown'); // active index 1
    pressKey(input, 'Enter');

    expect(input).toHaveValue(OTC_FUNDS[1].name);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('caps rendered options at RESULT_LIMIT and shows a truncation footer', async () => {
    fetchMock.mockResolvedValue(jsonResponse(MANY_FUNDS));

    const { input } = renderFundSearch();
    setValue(input, 'at');
    await flushSearch();

    expect(screen.getAllByRole('option')).toHaveLength(RESULT_LIMIT);
    expect(screen.getByText(/Showing first 50 of 60 matches/i)).toBeInTheDocument();
  });

  it('does not show the truncation footer when results fit within the cap', async () => {
    const { input } = renderFundSearch();
    setValue(input, 'otc');
    await flushSearch();

    expect(screen.getAllByRole('option')).toHaveLength(OTC_FUNDS.length);
    expect(screen.queryByText(/Showing first/i)).toBeNull();
  });

  it('selects the first option on Enter when results exist but no active row is set', async () => {
    const { input } = renderFundSearch();

    setValue(input, 'otc');
    await flushSearch();

    // Escape clears the active index (-1) but preserves results; a whitespace-only
    // edit then reopens via the cache-reuse path WITHOUT resetting the active index,
    // leaving the dropdown open with results and activeIndex === -1.
    pressKey(input, 'Escape');
    setValue(input, 'otc ');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(activeOptionIndex()).toBe(-1);

    pressKey(input, 'Enter');

    expect(input).toHaveValue(OTC_FUNDS[0].name);
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
