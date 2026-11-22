// Checks which Finnhub endpoints the free key can use for STIM and its peers.
// The key is read from .env.finnhub.local (git-ignored) and never printed.
// Run: node scripts/finnhub-test.mjs
import { readFileSync } from "node:fs";

let key = process.env.FINNHUB_API_KEY;
if (!key) {
  try {
    const text = readFileSync(new URL("../.env.finnhub.local", import.meta.url), "utf8");
    key = text.match(/^FINNHUB_API_KEY=(.+)$/m)?.[1]?.trim();
  } catch {}
}
if (!key) {
  console.error("No key found. Put FINNHUB_API_KEY=... in .env.finnhub.local first.");
  process.exit(1);
}

const tickers = ["STIM", "BWAY", "LFST"];
const endpoints = {
  "Price target": (s) => `stock/price-target?symbol=${s}`,
  "Ratings (buy/hold/sell counts)": (s) => `stock/recommendation?symbol=${s}`,
  "Upgrades and downgrades": (s) => `stock/upgrade-downgrade?symbol=${s}`,
  "Revenue estimates": (s) => `stock/revenue-estimate?symbol=${s}&freq=annual`,
  "EPS estimates": (s) => `stock/eps-estimate?symbol=${s}&freq=annual`,
  "Quote": (s) => `quote?symbol=${s}`,
};

for (const s of tickers) {
  console.log(`\n${s}`);
  for (const [name, path] of Object.entries(endpoints)) {
    const res = await fetch(`https://finnhub.io/api/v1/${path(s)}`, {
      headers: { "X-Finnhub-Token": key },
    });
    const body = await res.text();
    let summary;
    if (res.status === 403) summary = "not on the free plan";
    else if (res.status === 429) summary = "rate limited, rerun in a minute";
    else if (!res.ok) summary = `error ${res.status}`;
    else {
      const j = JSON.parse(body);
      const rows = Array.isArray(j) ? j : j.data;
      summary = Array.isArray(rows)
        ? `${rows.length} rows; latest: ${JSON.stringify(rows[0] ?? null)}`
        : JSON.stringify(j).slice(0, 200);
    }
    console.log(`  ${name}: ${summary}`);
  }
}
