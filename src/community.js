// Community publishing rules shared by the browser app, the local fixture and
// the scenario-api function. A published case is "live": every save of the
// owner's workspace refreshes the published copy, and deleting the case
// unpublishes it.
import { calculate, valueCase } from "./model.js";
import { seedNotes } from "./seedNotes.js";

export const TAGS = { base: "Base", bull: "Bull", bear: "Bear" };
export const ALIAS_MAX = 40;
export const PUBLISH_NOTES_MAX = 1000;
const ALIAS_RULE = /^[\p{L}\p{N} _.'-]+$/u;

export function normalizeAlias(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

// Clean up what the browser sent. Unknown fields are dropped.
export function normalizePublishSettings(input = {}) {
  return {
    visible: input.visible !== false,
    alias: normalizeAlias(input.alias),
    tag: Object.hasOwn(TAGS, input.tag) ? input.tag : "",
    notes: String(input.notes ?? "")
      .replace(/\r\n/g, "\n")
      .trim(),
    hideName: input.hideName === true,
    hideNotes: input.hideNotes === true,
    hideNumbers: input.hideNumbers === true,
  };
}

export const ANONYMOUS = "Anonymous member";

// Row notes with the member's own writing removed: notes they added are
// dropped and edited starter notes go back to the shared starter text.
export function starterNotesOnly(notes = {}) {
  return Object.fromEntries(
    Object.keys(notes)
      .filter((k) => Object.hasOwn(seedNotes, k))
      .map((k) => [k, seedNotes[k]]),
  );
}

// What members receive for one published case, applying the owner's hide
// choices. Runs on the server, so hidden parts never leave it.
export function sharedView(snapshot, settings) {
  const s = normalizePublishSettings(settings);
  if (s.hideNumbers)
    return {
      numbersHidden: true,
      prices: Object.fromEntries(
        COMMUNITY_YEARS.map((y) => [y, caseMetrics(snapshot, y).price]),
      ),
    };
  return {
    snapshot: s.hideNotes
      ? { ...snapshot, notes: starterNotesOnly(snapshot.notes) }
      : snapshot,
  };
}

// Returns { error, field } for the first problem, or null when the settings
// are acceptable. `takenNames` holds other members' usernames (lowercase).
export function publishProblem(settings, takenNames = []) {
  const s = normalizePublishSettings(settings);
  if (s.alias) {
    if (s.alias.length < 2)
      return {
        error: "Use at least 2 characters for the name.",
        field: "alias",
      };
    if (s.alias.length > ALIAS_MAX)
      return {
        error: `Use ${ALIAS_MAX} characters or fewer for the name.`,
        field: "alias",
      };
    if (!ALIAS_RULE.test(s.alias))
      return {
        error: "Use letters, numbers, spaces and . _ ' - only.",
        field: "alias",
      };
    if (takenNames.includes(s.alias.toLowerCase()))
      return {
        error: "That name belongs to another member. Choose a different one.",
        field: "alias",
      };
  }
  if (s.notes.length > PUBLISH_NOTES_MAX)
    return {
      error: `Keep the note to ${PUBLISH_NOTES_MAX} characters or fewer.`,
      field: "notes",
    };
  return null;
}

// A stable text form of a case, independent of key order (Postgres jsonb
// reorders keys), so a hash of it changes only when the case changes.
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`)
      .join(",")}}`;
  return JSON.stringify(value);
}

// After a save: which published cases changed (by content hash), and which
// cases are gone. `hashes` maps case id -> hash of canonical(case).
export function refreshPublished(published, hashes) {
  const changed = [],
    removed = [];
  for (const p of published) {
    if (!Object.hasOwn(hashes, p.caseId)) removed.push(p.caseId);
    else if (hashes[p.caseId] !== p.hash)
      changed.push({ caseId: p.caseId, hash: hashes[p.caseId] });
  }
  return { changed, removed };
}

export const COMMUNITY_YEARS = [2026, 2027, 2028];
export const COMMUNITY_METRICS = [
  { key: "revenue", label: "Revenue", unit: "money" },
  { key: "op", label: "Operating income", unit: "money" },
  { key: "ebitda", label: "EBITDA", unit: "money" },
  { key: "net", label: "Net income", unit: "money" },
  { key: "eps", label: "EPS", unit: "eps" },
  { key: "price", label: "Implied price", unit: "price" },
];

// Headline numbers for one published case in one year. The implied price
// uses the case's own valuation settings, the same as its summary bar.
export function caseMetrics(c, year) {
  const r = calculate(c)[year];
  let price = null;
  if (!(c.valuation.mode === "future" && year < 2027)) {
    const v = valueCase(c, c.valuation, year);
    price = Number.isFinite(v?.present) ? v.present : null;
  }
  const num = (x) => (Number.isFinite(x) ? x : null);
  return {
    revenue: num(r.revenue),
    op: num(r.op),
    ebitda: num(r.ebitda),
    // Net income for common holders, the same figure as Shareholder profit.
    net: num(r.common),
    eps: num(r.eps),
    price,
  };
}

export function median(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

// Group published cases by the name they are shown under, newest activity
// first. Nobody is pinned, including the owner and the viewer.
export function communityTable(entries, year) {
  const rows = entries.map((e) => ({
    ...e,
    metrics: e.snapshot
      ? caseMetrics(e.snapshot, year)
      : {
          revenue: null,
          op: null,
          ebitda: null,
          net: null,
          eps: null,
          price: e.prices?.[year] ?? null,
        },
  }));
  const medians = Object.fromEntries(
    COMMUNITY_METRICS.map(({ key }) => [
      key,
      median(rows.map((r) => r.metrics[key])),
    ]),
  );
  const groups = new Map();
  for (const r of rows) {
    const key = `${r.person}\u0000${r.shownAs}`;
    if (!groups.has(key))
      groups.set(key, { key, shownAs: r.shownAs, mine: r.mine, rows: [] });
    groups.get(key).rows.push(r);
  }
  const latest = (g) => Math.max(...g.rows.map((r) => Date.parse(r.updatedAt)));
  const list = [...groups.values()];
  list.forEach((g) =>
    g.rows.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
  );
  list.sort((a, b) => latest(b) - latest(a));
  return { medians, count: rows.length, groups: list };
}
