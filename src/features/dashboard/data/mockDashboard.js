// SAMPLE DATA. The backend has no budget, billing or release-order endpoints yet.
// getDashboard() is the single place to swap for a real API call; keep the shape.
// Amounts are in lakh rupees (1 L = 100,000). Months run April to March.
export const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
export const FINANCIAL_YEARS = ['2026-27', '2025-26'];

// null = month has not happened yet.
const RAW = {
  '2025-26': {
    budget: 1200,
    utilised: [62, 70, 85, 74, 90, 96, 110, 88, 120, 95, 82, 102],
    billed: [48, 60, 72, 70, 78, 85, 92, 80, 101, 88, 75, 90],
    orders: [14, 16, 19, 17, 21, 22, 25, 20, 27, 22, 19, 23],
  },
  '2026-27': {
    budget: 1350,
    utilised: [70, 78, 92, 81, 99, 104, 118, 96, 38, null, null, null],
    billed: [52, 66, 80, 76, 85, 93, 102, 70, 20, null, null, null],
    orders: [15, 17, 20, 18, 23, 24, 27, 21, 9, null, null, null],
  },
};

// Share of utilised amount by media category (sums to 100).
const MEDIA_SHARE = [
  ['Malayalam dailies', 38],
  ['English dailies', 27],
  ['Magazines and periodicals', 14],
  ['Kerala Gazette', 11],
  ['Government diary', 10],
];

const sum = a => a.reduce((t, v) => t + (v || 0), 0);

export function getDashboard(fy) {
  const r = RAW[fy];
  const L = 1e5;
  const utilised = sum(r.utilised) * L;
  const months = MONTHS.map((m, i) => ({
    month: m,
    utilised: r.utilised[i] == null ? null : r.utilised[i] * L,
    billed: r.billed[i] == null ? null : r.billed[i] * L,
    orders: r.orders[i],
  }));
  return {
    budget: r.budget * L,
    utilised,
    billed: sum(r.billed) * L,
    orders: sum(r.orders),
    months,
    media: MEDIA_SHARE.map(([name, pct]) => ({ name, value: Math.round((utilised * pct) / 100) })),
  };
}
