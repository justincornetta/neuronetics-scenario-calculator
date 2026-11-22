import test from "node:test";
import assert from "node:assert/strict";
import { previousClose } from "../src/quote.js";

// Daily bars stamped at the 9:30 am New York open (14:30 UTC in November).
const bar = (date) => Date.parse(`${date}T14:30:00Z`) / 1000;
const chart = (rows) => ({
  chart: {
    result: [
      {
        timestamp: rows.map(([d]) => bar(d)),
        indicators: { quote: [{ close: rows.map(([, c]) => c) }] },
      },
    ],
  },
});
const days = chart([
  ["2026-11-17", 1.2],
  ["2026-11-18", 1.24],
  ["2026-11-19", 1.25],
  ["2026-11-20", 1.3],
]);

test("during trading, today's partial bar is skipped", () => {
  // 11:00 am New York on Nov 20.
  const q = previousClose(days, Date.parse("2026-11-20T16:00:00Z"));
  assert.deepEqual(q, { price: 1.25, date: "2026-11-19" });
});

test("after the close, today's close counts", () => {
  // 5:00 pm New York on Nov 20.
  const q = previousClose(days, Date.parse("2026-11-20T22:00:00Z"));
  assert.deepEqual(q, { price: 1.3, date: "2026-11-20" });
});

test("on a weekend, Friday's close is used", () => {
  const q = previousClose(days, Date.parse("2026-11-22T15:00:00Z"));
  assert.deepEqual(q, { price: 1.3, date: "2026-11-20" });
});

test("missing or broken data gives no price", () => {
  assert.equal(previousClose(null), null);
  assert.equal(
    previousClose(
      chart([["2026-11-19", null]]),
      Date.parse("2026-11-21T15:00:00Z"),
    ),
    null,
  );
});
