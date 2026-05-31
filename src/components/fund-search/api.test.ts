import { beforeEach, describe, expect, it, vi } from 'vitest';
import { searchFunds } from './api';
import { FUNDS } from './__fixtures__/funds';
import { jsonResponse } from './test-utils';

describe('searchFunds', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(jsonResponse(FUNDS));
    vi.stubGlobal('fetch', fetchMock);
  });

  it('requests the funds endpoint with the term', async () => {
    const controller = new AbortController();
    await searchFunds('otc', controller.signal);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/funds?term=otc', {
      signal: controller.signal,
    });
  });

  it('URL-encodes spaces and special characters', async () => {
    await searchFunds('a b&c=1', new AbortController().signal);

    const [url] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/funds?term=a%20b%26c%3D1');
  });

  it('returns the parsed fund JSON on success', async () => {
    const result = await searchFunds('otc', new AbortController().signal);

    expect(result).toEqual(FUNDS);
  });

  it('throws when the response is not OK', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null, { ok: false, status: 503 }));

    await expect(searchFunds('otc', new AbortController().signal)).rejects.toThrow(
      'Request failed with 503',
    );
  });

  it('passes the AbortSignal through to fetch', async () => {
    const controller = new AbortController();
    await searchFunds('otc', controller.signal);

    expect(fetchMock.mock.calls[0][1].signal).toBe(controller.signal);
  });
});
