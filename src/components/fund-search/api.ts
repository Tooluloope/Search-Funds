import type { Fund } from './types';

export async function searchFunds(term: string, signal: AbortSignal): Promise<Fund[]> {
  const response = await fetch(`/api/v1/funds?term=${encodeURIComponent(term)}`, {
    signal,
  });

  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }

  return (await response.json()) as Fund[];
}
