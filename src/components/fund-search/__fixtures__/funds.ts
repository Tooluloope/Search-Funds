import type { Fund } from '../types';

// Small deterministic datasets for unit/component tests. The component tests mock
// fetch directly and queue whichever dataset a given term should resolve to, so
// these don't need to mirror real server filtering — they only need to be
// distinct, with the "otc b" set a narrower variant of the "otc" set.

export const FUNDS: Fund[] = [
  { id: 'f1', name: 'Apple Hospitality Fund', ticker: 'APLE', exchange: 'NYSE' },
  { id: 'f2', name: 'Apex Capital Fund', ticker: 'APXC', exchange: 'NASDAQ' },
  { id: 'f3', name: 'Global Blend Fund', ticker: 'GLBL', exchange: 'CBOE' },
];

export const OTC_FUNDS: Fund[] = [
  { id: 'o1', name: 'Harbor OTC Holdings Fund', ticker: 'HOTC', exchange: 'OTC Markets' },
  { id: 'o2', name: 'Summit OTC Blend Fund', ticker: 'SOTB', exchange: 'OTC Markets' },
  { id: 'o3', name: 'Cobalt OTC Bridge Fund', ticker: 'COTB', exchange: 'OTC Markets' },
];

// Narrower subset returned for the "otc b" query.
export const OTC_B_FUNDS: Fund[] = [
  { id: 'o2', name: 'Summit OTC Blend Fund', ticker: 'SOTB', exchange: 'OTC Markets' },
  { id: 'o3', name: 'Cobalt OTC Bridge Fund', ticker: 'COTB', exchange: 'OTC Markets' },
];

export const EMPTY_FUNDS: Fund[] = [];
