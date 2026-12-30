import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jsPDF } from "jspdf";
import { calculate, format, newCase, valueCase } from "../src/model.js";
import { modelReport, pdfFileName } from "../src/report.js";
import { drawModelPdf } from "../src/modelPdf.js";

const now = new Date(2026, 11, 29);
const row = (table, label) => table.rows.find((r) => r.label === label);
const texts = (r) => r.cells.map((c) => c.text);
const fonts = Object.fromEntries(
  [400, 600, 700].map((w) => [
    w,
    readFileSync(
      new URL(`../public/fonts/Inter-${w}.ttf`, import.meta.url),
    ).toString("base64"),
  ]),
);
const draw = (c) => drawModelPdf(jsPDF, fonts, modelReport(c, now));

test("the report shows the case's calculated figures", () => {
  const c = newCase("Bull");
  c.forecast[2027].ns.revenueGrowth = 31;
  const r = calculate(c),
    report = modelReport(c, now);
  assert.deepEqual(
    texts(row(report.ns, "Revenues")),
    [2025, 2026, 2027, 2028].map((y) => format(r[y].ns.revenue)),
  );
  assert.equal(row(report.ns, "Revenues").cells[2].sub, "+31.0% YoY");
  assert.deepEqual(
    texts(row(report.combined, "Income (loss) from operations")),
    [2025, 2026, 2027, 2028].map((y) => format(r[y].op)),
  );
  // Reported Q1–Q3 plus the Q4 estimate is the full year.
  for (const line of report.baseline.rows.filter(
    (x) => x.cells && !/margin/i.test(x.label),
  )) {
    const [, ytd, q4, , year] = line.cells.map((x) =>
      Number(x.text.replace("−", "-").replace(/[$m,]/g, "")),
    );
    assert.ok(Math.abs(ytd + q4 - year) < 0.011, line.label);
  }
});

test("the headline price follows the selected valuation method", () => {
  for (const mode of ["today", "future", "sotp"]) {
    const c = newCase("Case");
    c.valuation.mode = mode;
    const report = modelReport(c, now),
      price = format(valueCase(c).present, "price");
    assert.equal(report.stats[0].value, price);
    assert.equal(report.method.steps.lines.at(-1).value, price);
  }
  const c = newCase("Case");
  c.valuation.mode = "future";
  assert.equal(modelReport(c, now).summary.rows.at(-1).cells[1].text, "N/M");
});

test("inputs follow the cost method", () => {
  const c = newCase("Case");
  const inputs = (label) =>
    row(modelReport(c, now).ns, label).cells.map((x) => !!x.input);
  c.costMethods[2027].ns.mode = c.costMethods[2028].ns.mode = "margin";
  assert.deepEqual(inputs("Gross margin"), [false, false, true, true]);
  assert.deepEqual(inputs("Cost of revenues"), [false, false, false, false]);
  c.costMethods[2027].ns.mode = c.costMethods[2028].ns.mode = "costs";
  assert.deepEqual(inputs("Cost of revenues"), [false, false, true, true]);
});

test("every number the user sets in the price steps is marked as an input", () => {
  const c = newCase("Case");
  const marked = (mode) => {
    c.valuation.mode = mode;
    const { lines } = modelReport(c, now).method.steps;
    for (const l of lines)
      if (l.inputText) assert.ok(l.label.includes(l.inputText), l.label);
    return lines.filter((l) => l.input || l.inputText).length;
  };
  assert.equal(marked("sotp"), 7); // 3 multiples, debt, minority, cash, shares
  assert.equal(marked("today"), 1); // P/E multiple
  assert.equal(marked("future"), 2); // P/E multiple, required return
});

test("only notes with text are included", () => {
  const c = newCase("Case");
  c.notes = { "baseline-ns-revenue": "Mine", "forecast-company-eps": "  " };
  assert.deepEqual(modelReport(c, now).notes, [
    { label: "2026 baseline · NeuroStar · Revenues", text: "Mine" },
  ]);
});

test("draws every method, a loss, long notes and unusual names", () => {
  const c = newCase("Zoë’s Łódź ≈ 🚀 Ж ".repeat(5));
  c.notes = { "baseline-ns-revenue": "A long note → again.\n".repeat(200) };
  for (const mode of ["today", "future", "sotp"]) {
    c.valuation.mode = mode;
    c.valuation.year = 2026;
    c.valuation.quote = null;
    const doc = draw(c);
    assert.ok(doc.getNumberOfPages() > 6);
    assert.equal(doc.output().slice(0, 5), "%PDF-");
  }
  c.notes = {};
  assert.equal(draw(c).getNumberOfPages(), 5);
});

test("file names are safe and dated", () => {
  assert.equal(
    pdfFileName('Bull / "2028": best?', now),
    "Neuronetics model - Bull 2028 best - 2026-12-29.pdf",
  );
  assert.equal(
    pdfFileName("//", now),
    "Neuronetics model - Case - 2026-12-29.pdf",
  );
});
