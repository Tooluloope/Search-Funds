export type MockFund = {
  id: string;
  name: string;
  ticker: string;
  exchange: string;
};

// Deterministic dataset, hand-tuned for the E2E scenarios:
//   term "ap"    -> >=15 rows (overflows the ~9-row scroller for wrap/scroll tests)
//   term "otc"   -> 4 rows
//   term "otc b" -> strict, narrower subset (2 rows: "OTC Blend" / "OTC Bridge")
// The exchange field is never used for matching (mirrors server.js), so "OTC Markets"
// rows do not inflate the "otc" count.
export const FUNDS: MockFund[] = [
  { id: 'ap-01', name: 'Apex Growth Fund', ticker: 'APXG', exchange: 'NYSE' },
  { id: 'ap-02', name: 'Capital Blend Fund', ticker: 'CAPB', exchange: 'NASDAQ' },
  { id: 'ap-03', name: 'Maple Ridge Fund', ticker: 'MPLR', exchange: 'CBOE' },
  { id: 'ap-04', name: 'Apollo American Fund', ticker: 'APLO', exchange: 'CME' },
  { id: 'ap-05', name: 'Snap Horizon Fund', ticker: 'SNAP', exchange: 'NYSE' },
  { id: 'ap-06', name: 'Apricot Reserve Fund', ticker: 'APRT', exchange: 'NASDAQ' },
  { id: 'ap-07', name: 'Landscape Partners Fund', ticker: 'LSCP', exchange: 'CBOE' },
  { id: 'ap-08', name: 'Therapy Income Fund', ticker: 'THRP', exchange: 'CME' },
  { id: 'ap-09', name: 'Rapture Capital Fund', ticker: 'RAPT', exchange: 'NYSE' },
  { id: 'ap-10', name: 'Pineapple Growth Fund', ticker: 'PNAP', exchange: 'NASDAQ' },
  { id: 'ap-11', name: 'Grapevine Fund', ticker: 'GRPV', exchange: 'CBOE' },
  { id: 'ap-12', name: 'Escape Velocity Fund', ticker: 'ESCV', exchange: 'CME' },
  { id: 'ap-13', name: 'Wraparound Income Fund', ticker: 'WRAP', exchange: 'NYSE' },
  { id: 'ap-14', name: 'Cape Town Fund', ticker: 'CPTN', exchange: 'NASDAQ' },
  { id: 'ap-15', name: 'Apparel Holdings Fund', ticker: 'APRL', exchange: 'CBOE' },
  { id: 'ap-16', name: 'Recap Partners Fund', ticker: 'RCAP', exchange: 'CME' },
  { id: 'ap-17', name: 'Aptitude Fund', ticker: 'APTI', exchange: 'NYSE' },

  { id: 'otc-01', name: 'Harbor OTC Holdings Fund', ticker: 'HOTC', exchange: 'OTC Markets' },
  { id: 'otc-02', name: 'Summit OTC Blend Fund', ticker: 'SOTB', exchange: 'OTC Markets' },
  { id: 'otc-03', name: 'Cobalt OTC Bridge Fund', ticker: 'COTB', exchange: 'OTC Markets' },
  { id: 'otc-04', name: 'Cedar OTC Reserve Fund', ticker: 'CDOT', exchange: 'OTC Markets' },
];

// 60 rows all matching "at", to exercise the client-side cap + truncation footer.
export const MANY_FUNDS: MockFund[] = Array.from({ length: 60 }, (_, i) => ({
  id: `at-${i}`,
  name: `Atlas ${String(i).padStart(2, '0')} Fund`,
  ticker: `AT${String(i).padStart(2, '0')}`,
  exchange: 'NYSE',
}));

// Mirrors server.js: case-insensitive substring match on name OR ticker.
export function filterFunds(funds: MockFund[], rawTerm: string | null): MockFund[] {
  if (!rawTerm) {
    return funds;
  }

  const term = rawTerm.toLocaleLowerCase();
  return funds.filter(
    (fund) =>
      fund.name.toLowerCase().includes(term) || fund.ticker.toLowerCase().includes(term),
  );
}
