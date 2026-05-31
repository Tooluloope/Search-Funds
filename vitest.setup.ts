import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom does not implement scrollIntoView, but the autocomplete hook calls it on
// the active option whenever the dropdown is open with an active index. Stub it
// globally so keyboard-nav / hover / reopen tests don't crash.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = vi.fn();
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
