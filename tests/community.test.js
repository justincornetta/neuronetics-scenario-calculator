import test from "node:test";
import assert from "node:assert/strict";
import { newCase } from "../src/model.js";
import {
  canonical,
  caseMetrics,
  communityTable,
  median,
  normalizePublishSettings,
  publishProblem,
  refreshPublished,
  sharedView,
} from "../src/community.js";
import { seedNotes } from "../src/seedNotes.js";

test("publish settings are cleaned and checked", () => {
  assert.deepEqual(
    normalizePublishSettings({
      alias: "  Clinic   watcher ",
      tag: "moon",
      notes: " hi\r\nthere ",
      extra: 1,
    }),
    {
      visible: true,
      alias: "Clinic watcher",
      tag: "",
      notes: "hi\nthere",
      hideName: false,
      hideNotes: false,
      hideNumbers: false,
    },
  );
  assert.equal(normalizePublishSettings({ visible: false }).visible, false);
  assert.equal(publishProblem({ alias: "", tag: "bull" }), null);
  assert.equal(publishProblem({ alias: "José O'Neil-2" }), null);
  assert.equal(publishProblem({ alias: "x" }).field, "alias");
  assert.equal(publishProblem({ alias: "a".repeat(41) }).field, "alias");
  assert.equal(publishProblem({ alias: "<script>" }).field, "alias");
  assert.equal(
    publishProblem({ alias: "Maria_K" }, ["maria_k"]).error,
    "That name belongs to another member. Choose a different one.",
  );
  assert.equal(publishProblem({ notes: "n".repeat(1001) }).field, "notes");
});

test("saving refreshes changed published cases and drops deleted ones", () => {
  const { changed, removed } = refreshPublished(
    [
      { caseId: "a", hash: "h1" },
      { caseId: "b", hash: "h2" },
      { caseId: "gone", hash: "h3" },
    ],
    { a: "h1-new", b: "h2", other: "h9" },
  );
  assert.deepEqual(changed, [{ caseId: "a", hash: "h1-new" }]);
  assert.deepEqual(removed, ["gone"]);
});

test("canonical form ignores key order, so reordered jsonb is not a change", () => {
  const c = newCase();
  const reordered = Object.fromEntries(Object.entries(c).reverse());
  assert.equal(canonical(reordered), canonical(c));
  assert.notEqual(canonical({ ...c, name: "Other" }), canonical(c));
});

test("median handles odd, even and missing values", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([null, 5, NaN]), 5);
  assert.equal(median([null]), null);
});

test("community table groups by shown name, newest first, with medians", () => {
  const c = newCase("One"),
    bull = newCase("Bull");
  bull.forecast[2027].ns.revenueGrowth = 20;
  const entry = (id, person, shownAs, snapshot, updatedAt, mine = false) => ({
    id,
    person,
    shownAs,
    snapshot,
    updatedAt,
    mine,
    name: snapshot.name,
  });
  const t = communityTable(
    [
      entry("1", "p1", "owner", c, "2026-11-10T00:00:00Z", true),
      entry("2", "p2", "maria", c, "2026-11-12T00:00:00Z"),
      entry("3", "p2", "maria", bull, "2026-11-20T00:00:00Z"),
    ],
    2028,
  );
  assert.equal(t.count, 3);
  // Nobody is pinned: the most recently active person comes first.
  assert.deepEqual(
    t.groups.map((g) => g.shownAs),
    ["maria", "owner"],
  );
  assert.deepEqual(
    t.groups[0].rows.map((r) => r.id),
    ["3", "2"],
  );
  assert.equal(t.medians.revenue, caseMetrics(c, 2028).revenue);
  assert.ok(caseMetrics(bull, 2028).revenue > caseMetrics(c, 2028).revenue);
});

test("discounted-target cases have no FY2026 implied price, like the summary bar", () => {
  const c = newCase();
  c.valuation.mode = "future";
  assert.equal(caseMetrics(c, 2026).price, null);
  assert.ok(Number.isFinite(caseMetrics(c, 2028).price));
});

test("hide choices are applied before anything is shared", () => {
  const c = newCase();
  const seedKey = Object.keys(seedNotes)[0];
  c.notes = {
    ...c.notes,
    [seedKey]: "my private take",
    "my-own-row": "secret",
  };
  assert.equal(
    normalizePublishSettings({ hideName: "yes" }).hideName,
    false,
    "only a real true hides",
  );

  const full = sharedView(c, {});
  assert.equal(full.snapshot.notes["my-own-row"], "secret");

  const noNotes = sharedView(c, { hideNotes: true });
  assert.equal(noNotes.snapshot.notes[seedKey], seedNotes[seedKey]);
  assert.equal(noNotes.snapshot.notes["my-own-row"], undefined);
  assert.ok(!JSON.stringify(noNotes).includes("secret"));
  assert.ok(!JSON.stringify(noNotes).includes("my private take"));
  assert.equal(
    c.notes["my-own-row"],
    "secret",
    "the owner's case is untouched",
  );

  const priceOnly = sharedView(c, { hideNumbers: true });
  assert.equal(priceOnly.snapshot, undefined);
  assert.equal(priceOnly.numbersHidden, true);
  assert.deepEqual(Object.keys(priceOnly.prices), ["2026", "2027", "2028"]);
  assert.equal(priceOnly.prices[2028], caseMetrics(c, 2028).price);
  assert.ok(!JSON.stringify(priceOnly).includes("secret"));
});

test("price-only cases show a price and count only toward the price median", () => {
  const c = newCase();
  const full = {
    id: "a",
    person: "p1",
    shownAs: "A",
    updatedAt: "2026-11-20T00:00:00Z",
    ...sharedView(c, {}),
  };
  const priceOnly = {
    id: "b",
    person: "p2",
    shownAs: "Anonymous member",
    updatedAt: "2026-11-21T00:00:00Z",
    prices: { 2028: 5 },
  };
  const t = communityTable([full, priceOnly], 2028);
  const row = t.groups.flatMap((g) => g.rows).find((r) => r.id === "b");
  assert.deepEqual(row.metrics, {
    revenue: null,
    op: null,
    ebitda: null,
    net: null,
    eps: null,
    price: 5,
  });
  assert.equal(t.medians.revenue, caseMetrics(c, 2028).revenue);
});
