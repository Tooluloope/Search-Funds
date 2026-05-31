import { act, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { FundSearch } from '../FundSearch';
import { DEBOUNCE_DELAY } from './constants';

type ResponseInit = { ok?: boolean; status?: number };

// Minimal Response stand-in good enough for searchFunds (reads .ok, .status, .json()).
export function jsonResponse(data: unknown, init: ResponseInit = {}): Response {
  const ok = init.ok ?? true;
  return {
    ok,
    status: init.status ?? (ok ? 200 : 500),
    json: async () => data,
  } as Response;
}

// A controllable promise, for holding fetch pending to observe the loading state.
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// userEvent.type() hangs under Vitest fake timers in this stack, so the component
// tests drive the input with fireEvent. handleInputChange's cache logic only
// compares each new value against the previous committed value, so setting the
// full value in one change() faithfully reproduces typing/backspacing.
export function setValue(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } });
}

export function pressKey(input: HTMLElement, key: string) {
  fireEvent.keyDown(input, { key });
}

// Fire the debounce timer AND flush the awaited fetch/json microtasks in one step.
export async function flushSearch(ms = DEBOUNCE_DELAY) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

// Render the real component (no StrictMode) and hand back the combobox input.
export function renderFundSearch() {
  const view = render(<FundSearch />);
  const input = screen.getByRole('combobox');
  return { ...view, input };
}
