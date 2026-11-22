// The previous trading day's closing price, taken from a Yahoo Finance daily
// chart. Used by scenario-api to fill each case's share price by default.
export const QUOTE_SYMBOL = "STIM";
export const quoteUrl = (symbol = QUOTE_SYMBOL) =>
  `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=10d&interval=1d`;

// Calendar date (YYYY-MM-DD) and minutes past midnight in New York.
function newYork(ms) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(ms))
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

// The last completed daily close before `now`: today's bar counts only after
// the 4:00 pm New York close (plus 15 minutes for the final print).
/** @returns {{ price: number, date: string } | null} */
export function previousClose(chart, now = Date.now()) {
  const result = chart?.chart?.result?.[0];
  const times = result?.timestamp || [];
  const closes = result?.indicators?.quote?.[0]?.close || [];
  const today = newYork(now);
  /** @type {{ price: number, date: string } | null} */
  let best = null;
  times.forEach((t, i) => {
    const price = closes[i];
    if (!(Number.isFinite(price) && price > 0)) return;
    const { date } = newYork(t * 1000);
    if (date > today.date) return;
    if (date === today.date && today.minutes < 16 * 60 + 15) return;
    if (!best || date > best.date)
      best = { price: Math.round(price * 10000) / 10000, date };
  });
  return best;
}
