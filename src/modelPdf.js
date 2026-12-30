// Draws a case's report (report.js) as a letter-size PDF with real, selectable
// text. jsPDF and the fonts load only when someone downloads.
import { modelReport, pdfFileName } from "./report.js";

const INK = "#1b1714",
  MUTED = "#747169",
  LINE = "#d8d1c7",
  SAND = "#e8ded1",
  SOFT = "#f6f4ef",
  ACCENT = "#8e6214";
const LEFT = 44,
  RIGHT = 568,
  TOP = 48,
  BOTTOM = 742,
  WIDTH = RIGHT - LEFT;

export function drawModelPdf(jsPDF, fonts, report) {
  const doc = new jsPDF({ unit: "pt", format: "letter", compress: true });
  for (const [weight, data] of Object.entries(fonts)) {
    doc.addFileToVFS(`Inter-${weight}.ttf`, data);
    doc.addFont(`Inter-${weight}.ttf`, `Inter${weight}`, "normal");
  }
  doc.setProperties({ title: `Neuronetics model: ${report.name}` });
  doc.setLineWidth(0.6);
  let y = TOP;

  // Names and notes can hold characters the font lacks: swap the common ones,
  // drop emoji and show "?" for the rest instead of printing garbage.
  const swaps = {
    "≈": "~",
    "≥": ">=",
    "≤": "<=",
    "→": "->",
    ł: "l",
    Ł: "L",
    "\t": " ",
  };
  doc.setFont("Inter400");
  const glyphs = doc.getFont().metadata;
  const clean = (text) =>
    [...String(text).normalize("NFC")]
      .map((ch) => {
        if (ch === "\n") return ch;
        const s = swaps[ch] ?? ch;
        if ([...s].every((x) => glyphs.characterToGlyph(x.codePointAt(0))))
          return s;
        const bare = ch.normalize("NFKD").replace(/\p{M}/gu, "");
        if (
          bare &&
          [...bare].every((x) => glyphs.characterToGlyph(x.codePointAt(0)))
        )
          return bare;
        return /[\p{Extended_Pictographic}\p{M}\p{C}]/u.test(ch) ? "" : "?";
      })
      .join("");
  const style = (size, weight = 400, color = INK) => {
    doc.setFont(`Inter${weight}`);
    doc.setFontSize(size);
    doc.setTextColor(color);
  };
  const write = (text, x, at, align = "left") =>
    doc.text(clean(text), x, at, { align });
  const wrap = (text, width) => doc.splitTextToSize(clean(text), width);
  const rule = (at, color = LINE, from = LEFT, to = RIGHT) => {
    doc.setDrawColor(color);
    doc.line(from, at, to, at);
  };
  const newPage = () => {
    doc.addPage();
    y = TOP;
  };
  const need = (height) => {
    if (y + height > BOTTOM) newPage();
  };

  function heading(text, note, keepWith = 80) {
    need(keepWith);
    style(15, 700);
    write(text, LEFT, y + 12);
    y += 20;
    if (note) paragraph(note);
    y += 6;
  }
  function subheading(text, note, keepWith = 60) {
    need(keepWith);
    style(10.5, 700);
    write(text, LEFT, y + 10);
    y += 16;
    if (note) paragraph(note);
    y += 4;
  }
  function paragraph(text, size = 8.5) {
    style(size, 400, MUTED);
    for (const line of wrap(text, WIDTH)) {
      need(size * 1.45);
      style(size, 400, MUTED);
      doc.text(line, LEFT, y + size);
      y += size * 1.45;
    }
  }
  function table({ columns, rows }, { first = 190, widths } = {}) {
    const n = columns.length - 1,
      cols = widths || Array(n).fill((WIDTH - first) / n);
    const edge = (i) =>
      LEFT + first + cols.slice(0, i + 1).reduce((a, b) => a + b, 0) - 6;
    const head = () => {
      doc.setFillColor(SAND);
      doc.rect(LEFT, y, WIDTH, 18, "F");
      style(8, 600);
      write(columns[0], LEFT + 6, y + 12);
      columns.slice(1).forEach((c, i) => write(c, edge(i), y + 12, "right"));
      y += 18;
    };
    need(60);
    head();
    for (const row of rows) {
      const tall = row.cells?.some((c) => c.sub);
      style(8.5, row.total ? 700 : 400);
      const label = row.group ? [] : wrap(row.label, first - 14).slice(0, 2);
      const height = row.group ? 17 : tall || label.length > 1 ? 25 : 15.5;
      // A group title never sits alone at the foot of a page.
      if (y + height + (row.group ? 32 : 0) > BOTTOM) {
        newPage();
        head();
      }
      if (row.group) {
        doc.setFillColor(SOFT);
        doc.rect(LEFT, y, WIDTH, height, "F");
        style(8.5, 700);
        write(row.group, LEFT + 6, y + 11.5);
      } else {
        const weight = row.total ? 700 : 400,
          base = y + 10.8;
        style(8.5, weight);
        doc.text(label, LEFT + 6, base, { lineHeightFactor: 1.15 });
        row.cells.forEach((c, i) => {
          style(
            c.muted ? 7.5 : 8.5,
            c.input && !row.total
              ? 600
              : weight === 700 && !c.muted
                ? 700
                : 400,
            c.input ? ACCENT : c.muted ? MUTED : INK,
          );
          write(c.text, edge(i), base, "right");
          if (c.sub) {
            style(6.5, 400, MUTED);
            write(c.sub, edge(i), base + 9, "right");
          }
        });
      }
      y += height;
      rule(y);
    }
    y += 8;
  }
  // Step lines (op, label, amount) that add up to a total, at half width.
  function steps(lines, x, width, at) {
    for (const l of lines) {
      const weight = l.total ? 700 : 400;
      if (l.total) rule(at, INK, x, x + width);
      style(8.5, 400, MUTED);
      write(l.op || "", x, at + 11);
      style(8.5, weight);
      const label = wrap(l.label, width - 64);
      if (l.inputText && label.length === 1) {
        // The user's own number inside a label prints in gold.
        const [text] = label,
          from = text.lastIndexOf(l.inputText),
          to = from + l.inputText.length;
        let cursor = x + 14;
        for (const [part, gold] of [
          [text.slice(0, from), false],
          [text.slice(from, to), true],
          [text.slice(to), false],
        ]) {
          if (!part) continue;
          style(8.5, gold ? 600 : 400, gold ? ACCENT : INK);
          doc.text(part, cursor, at + 11);
          cursor += doc.getTextWidth(part);
        }
      } else doc.text(label, x + 14, at + 11, { lineHeightFactor: 1.2 });
      style(8.5, l.input ? 600 : weight, l.input ? ACCENT : INK);
      write(l.value, x + width, at + 11, "right");
      at += 5.5 + label.length * 10.2;
    }
    return at;
  }

  // Page 1: the answer, then the summary.
  style(8.5, 600, ACCENT);
  write("NEURONETICS (STIM) FINANCIAL MODEL", LEFT, y + 6);
  y += 20;
  style(22, 700);
  for (const line of wrap(report.name, WIDTH)) {
    doc.text(line, LEFT, y + 16);
    y += 27;
  }
  style(8.5, 400, MUTED);
  write(`Downloaded ${report.date}`, LEFT, y + 6);
  y += 24;
  const third = WIDTH / 3;
  rule(y);
  report.stats.forEach((s, i) => {
    const x = LEFT + i * third + (i ? 14 : 0);
    if (i) {
      doc.setDrawColor(LINE);
      doc.line(LEFT + i * third, y + 12, LEFT + i * third, y + 66);
    }
    style(8.5, 600);
    write(s.label, x, y + 20);
    style(22, 700);
    write(s.value, x, y + 45);
    style(7.5, 400, MUTED);
    doc.text(wrap(s.sub, third - 20), x, y + 60);
  });
  y += 80;
  rule(y);
  y += 20;
  heading("Summary");
  table(report.summary);
  y += 10;
  subheading(
    "FY2026 against company guidance",
    "Company ranges from the Q3 2026 results release and call, November 4, 2026.",
    110,
  );
  table(report.guidance);
  y += 4;
  // Colored to match the figures it explains.
  style(8.5, 600, ACCENT);
  write("Gold figures", LEFT, y + 9);
  const w = doc.getTextWidth("Gold figures ");
  style(8.5, 400, MUTED);
  write(
    "on the next pages are this model’s inputs. Everything else is reported or calculated.",
    LEFT + w,
    y + 9,
  );

  newPage();
  heading(
    "1. 2026 Baseline",
    "Reported Q1–Q3 2026 plus this model’s Q4 estimate gives the FY2026 starting point.",
  );
  table(report.baseline, { first: 188, widths: [58, 62, 58, 48, 62, 48] });

  newPage();
  heading("2. NeuroStar Expenses & Results");
  table(report.ns);
  y += 14;
  heading("3. Greenbrook Expenses & Results", "", 260);
  table(report.gb);

  newPage();
  heading("4. Consolidated Expenses & Results");
  table(report.combined, { first: 208 });
  if (report.taxNote) paragraph(report.taxNote);

  newPage();
  heading("5. Earnings per share");
  table(report.shares);
  y += 14;
  heading("6. Valuation & price target", report.method.note, 330);
  const half = (WIDTH - 32) / 2,
    start = y;
  style(10.5, 700);
  write("Implied share price", LEFT, start + 10);
  write("Today’s valuation", LEFT + half + 32, start + 10);
  let left = steps(report.method.steps.lines, LEFT, half, start + 18);
  if (report.method.steps.reason) {
    style(8.5, 400, MUTED);
    const why = wrap(report.method.steps.reason, half);
    doc.text(why, LEFT, left + 13, { lineHeightFactor: 1.3 });
    left += 8 + why.length * 11;
  }
  const right = steps(report.market, LEFT + half + 32, half, start + 18);
  y = Math.max(left, right) + 20;
  subheading("Implied price by framework", report.gridNote, 190);
  table(report.grid, { first: 160 });

  if (report.notes.length) {
    newPage();
    heading("Notes");
    for (const n of report.notes) {
      style(8.5, 400);
      const lines = wrap(n.text, WIDTH);
      need(16 + Math.min(lines.length, 3) * 12);
      style(8.5, 700);
      write(n.label, LEFT, y + 9);
      y += 14;
      for (const line of lines) {
        need(12);
        style(8.5, 400);
        doc.text(line, LEFT, y + 8.5);
        y += 12;
      }
      y += 9;
    }
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    rule(756);
    style(7, 400, MUTED);
    const [name] = wrap(report.name, 200);
    write(
      `${name} · $ in millions, except per share · E = estimate · N/M = not meaningful`,
      LEFT,
      768,
    );
    write(`Page ${p} of ${pages}`, RIGHT, 768, "right");
  }
  return doc;
}

async function fontData(weight) {
  const res = await fetch(`${import.meta.env.BASE_URL}fonts/Inter-${weight}.ttf`);
  if (!res.ok) throw Error("The PDF fonts could not be loaded.");
  let binary = "";
  for (const b of new Uint8Array(await res.arrayBuffer()))
    binary += String.fromCharCode(b);
  return btoa(binary);
}

export async function downloadModelPdf(c) {
  const [{ jsPDF }, ...fonts] = await Promise.all([
    import("jspdf"),
    ...[400, 600, 700].map(fontData),
  ]);
  const doc = drawModelPdf(
    jsPDF,
    { 400: fonts[0], 600: fonts[1], 700: fonts[2] },
    modelReport(c),
  );
  doc.save(pdfFileName(c.name));
}
