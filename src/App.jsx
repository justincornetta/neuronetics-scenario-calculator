import React, {
  useId,
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
} from "react";
import { createPortal } from "react-dom";
import {
  CaretDown,
  CaretRight,
  ArrowUpRight,
  Copy,
  DownloadSimple,
  UploadSimple,
  X,
  Check,
  ArrowsLeftRight,
  Info,
  Calculator,
  Note,
  NotePencil,
  Plus,
  ShareNetwork,
  UsersThree,
  Trash,
} from "@phosphor-icons/react";
import {
  YEARS,
  SOURCES,
  seed,
  clone,
  format,
  newCase,
  calculate,
  valueCase,
  valuePick,
  valueSotp,
  SOTP_METRICS,
  marketToday,
  impliedMultiple,
  VALUATION_METRICS,
  getAt,
  setAt,
  segmentRows,
  consolidatedRows,
  shareRows,
  formula,
  differences,
  contributions,
  parseBackup,
  validateCase,
  costMethod,
  baselineQuarter,
  updateCostInput,
  segment,
} from "./model.js";
import quarterly from "./quarterly.json";
import peerSeed from "./peers.json";
import { helpFor } from "./metricHelp.js";
const ReadOnlyContext = createContext(false);
function ModelInput(props) {
  const readOnly = useContext(ReadOnlyContext);
  return <input {...props} disabled={readOnly || props.disabled} />;
}
function ModelSelect(props) {
  const readOnly = useContext(ReadOnlyContext);
  return (
    <select
      {...props}
      disabled={
        (readOnly && props["aria-label"] !== "Summary year") || props.disabled
      }
    />
  );
}
export const STORAGE = "neuronetics-scenarios-v1";
const segNames = { ns: "NeuroStar", gb: "Greenbrook" };
const yearLabel = (y) => `FY${y}${y > 2025 ? "E" : ""}`;
const shortLabel = {
  base: "2026 baseline",
  forecast: "Forecast",
  ns: "NeuroStar",
  gb: "Greenbrook",
  revenue: "sales",
  revenueGrowth: "sales growth",
  cogs: "direct costs",
  costGrowth: "direct-cost growth",
  sga: "SG&A",
  sgaGrowth: "SG&A growth",
  rd: "research",
  rdGrowth: "research growth",
  margin: "gross margin",
  costMethods: "Cost assumptions",
  mode: "input method",
  basis: "cost entry",
  corporate: "unallocated G&A",
  corporateGrowth: "unallocated G&A growth",
  interest: "interest",
  other: "other income",
  debtLoss: "debt retirement loss",
  tax: "tax expense",
  taxMode: "tax method",
  taxRate: "tax rate",
  basic: "basic shares",
  diluted: "diluted shares",
  nci: "minority owners’ profit",
  adjustment: "reconciliation adjustment",
};
function fieldLabel(path) {
  return path
    .split(".")
    .map((p) => shortLabel[p] || p)
    .join(" · ");
}
function initial() {
  try {
    const s = localStorage.getItem(STORAGE);
    if (s) return { cases: parseBackup(s), warning: "" };
  } catch {
    return {
      cases: [newCase()],
      warning:
        "Saved data could not be opened. A fresh case is shown; export it before replacing your saved data.",
    };
  }
  return { cases: [newCase()], warning: "" };
}
function HelpTip({ help, label }) {
  const [pos, setPos] = useState(null);
  const btn = useRef(null);
  const id = useId();
  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [pos]);
  if (!help) return null;
  const open = () => {
    const r = btn.current.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 32);
    const left = Math.max(16, Math.min(r.left, window.innerWidth - width - 16));
    const below = window.innerHeight - r.bottom > 220;
    setPos(
      below
        ? { left, width, top: r.bottom + 6 }
        : { left, width, bottom: window.innerHeight - r.top + 6 },
    );
  };
  return (
    <span
      className="metric-help"
      onMouseEnter={open}
      onMouseLeave={() => setPos(null)}
    >
      <button
        ref={btn}
        type="button"
        className="metric-help-button"
        aria-label={`What is ${label}?`}
        aria-describedby={pos ? id : undefined}
        aria-expanded={!!pos}
        onClick={() => !pos && open()}
        onFocus={open}
        onBlur={() => setPos(null)}
        onKeyDown={(e) => e.key === "Escape" && setPos(null)}
      >
        <Info size={14} />
      </button>
      {pos &&
        createPortal(
          <span
            role="tooltip"
            id={id}
            className="metric-help-pop"
            style={{ position: "fixed", ...pos }}
          >
            <strong>{label}</strong>
            <HelpBody help={help} />
          </span>,
          document.body,
        )}
    </span>
  );
}
function HelpBody({ help }) {
  return (
    <>
      <span className="metric-help-what">{help.what}</span>
      {help.calc && (
        <table className="metric-help-calc">
          <tbody>
            {help.calc.map(([op, text, value], i) => (
              <tr key={i} className={op === "=" ? "total" : undefined}>
                <td className="op">{op}</td>
                <td>{text}</td>
                <td className="amount">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {helpPoints(help).length > 0 && (
        <ul className="metric-help-points">
          {helpPoints(help).map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
      {help.tip && <span className="metric-help-tip">{help.tip}</span>}
      {help.source && <small>{help.source}</small>}
    </>
  );
}
// A number that explains itself: hover or keyboard focus shows the math and
// sources. No click action.
function MathValue({ text, label, help }) {
  const [pos, setPos] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    window.addEventListener("scroll", close, true);
    return () => window.removeEventListener("scroll", close, true);
  }, [pos]);
  const show = () => {
    const r = ref.current.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 32);
    const left = Math.max(
      16,
      Math.min(r.right - width, window.innerWidth - width - 16),
    );
    const below = window.innerHeight - r.bottom > 260;
    setPos(
      below
        ? { left, width, top: r.bottom + 6 }
        : { left, width, bottom: window.innerHeight - r.top + 6 },
    );
  };
  return (
    <>
      <span
        ref={ref}
        tabIndex={0}
        className="math-value"
        aria-label={`${label}: ${text}`}
        onMouseEnter={show}
        onMouseLeave={() => setPos(null)}
        onFocus={show}
        onBlur={() => setPos(null)}
        onKeyDown={(e) => e.key === "Escape" && setPos(null)}
      >
        {text}
      </span>
      {pos &&
        createPortal(
          <span
            role="tooltip"
            className="metric-help-pop"
            style={{ position: "fixed", ...pos }}
          >
            <strong>{label}</strong>
            <HelpBody help={help} />
          </span>,
          document.body,
        )}
    </>
  );
}
// Long "includes" text reads better as short bullets, one per sentence.
function helpPoints(help) {
  if (help.points) return help.points;
  if (!help.includes) return [];
  return help.includes
    .split(/(?<=[.;])\s+(?=[A-Z$(])/)
    .map((x) => x.trim())
    .filter(Boolean);
}
function withTip(help, tip) {
  if (!help) return tip ? { what: tip } : null;
  return tip ? { ...help, tip } : help;
}
function MetricLabel({ text, help }) {
  return (
    <span className="metric-label">
      <strong>{text}</strong>
      <HelpTip help={help} label={text} />
    </span>
  );
}
// The reconciliation adjustment is a hidden model line: segment costs plus
// Unallocated G&A already equal reported operating expenses, so it is zero.
// Show it only if a saved case actually uses it.
function usesAdjustment(results) {
  return YEARS.some((y) => Math.abs(results[y]?.adjustment ?? 0) > 1e-9);
}
// Combined NeuroStar + Greenbrook figure from a period's segment data.
function combinedValue(raw, key) {
  const a = segment(raw.ns),
    b = segment(raw.gb);
  const revenue = a.revenue + b.revenue,
    cogs = a.cogs + b.cogs,
    gp = revenue - cogs,
    opex = a.opex + b.opex + (raw.corporate ?? 0) + (raw.adjustment ?? 0),
    op = gp - opex,
    da = raw.da ?? 0,
    ebitda = op + da;
  return {
    revenue,
    cogs,
    gp,
    margin: revenue > 0 ? (gp / revenue) * 100 : null,
    opex,
    op,
    opMargin: revenue > 0 ? (op / revenue) * 100 : null,
    ebitda,
    ebitdaMargin: revenue > 0 ? (ebitda / revenue) * 100 : null,
  }[key];
}
// A note icon per metric. Click opens a dialog to read or edit the note;
// filled icons mark rows that already have one.
function NoteInput({ value, onChange, label }) {
  const readOnly = useContext(ReadOnlyContext);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const btn = useRef(null);
  const has = !!value?.trim();
  if (readOnly && !has) return <span className="note-empty">—</span>;
  const close = () => {
    setOpen(false);
    btn.current?.focus();
  };
  const save = () => {
    if (draft !== (value || "")) onChange(draft);
    close();
  };
  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`note-button ${has ? "has-note" : ""}`}
        aria-label={`${has ? "View or edit" : "Add"} note for ${label}`}
        title={
          has
            ? value.slice(0, 160) + (value.length > 160 ? "…" : "")
            : "Add a note"
        }
        onClick={() => {
          setDraft(value || "");
          setOpen(true);
        }}
      >
        {has ? <Note weight="fill" size={17} /> : <NotePencil size={17} />}
      </button>
      {open &&
        createPortal(
          <div className="modal-backdrop" onClick={readOnly ? close : save}>
            <div
              className="modal note-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="note-title"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === "Escape") close();
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
                if (e.key === "Tab") {
                  const nodes = [
                    ...e.currentTarget.querySelectorAll("textarea,button"),
                  ];
                  const first = nodes[0],
                    last = nodes.at(-1);
                  if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                  } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                  }
                }
              }}
            >
              <span className="note-modal-kicker">Notes</span>
              <h2 id="note-title">{label}</h2>
              {readOnly ? (
                <p className="note-text">{value}</p>
              ) : (
                <textarea
                  autoFocus
                  className="note-textarea"
                  rows={8}
                  maxLength={2000}
                  placeholder="Rationale, management guidance, benchmarks…"
                  aria-label={`Note for ${label}`}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
              )}
              <div>
                {readOnly ? (
                  <button type="button" onClick={close}>
                    Close
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={close}>
                      Cancel
                    </button>
                    <button type="button" className="primary" onClick={save}>
                      Save note
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
const INPUT_TIPS = new Set([
  "adjustment",
  "interest",
  "debtLoss",
  "other",
  "tax",
  "nci",
  "basic",
  "diluted",
]);
function NumberInput({
  value,
  onChange,
  label,
  unit = "money",
  min,
  max,
  optional = false,
}) {
  const [raw, setRaw] = useState(
    value == null
      ? ""
      : String(
          Number(value.toFixed(unit === "pct" || unit === "price" ? 2 : 3)),
        ),
  );
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!focused)
      setRaw(
        value == null
          ? ""
          : String(
              Number(value.toFixed(unit === "pct" || unit === "price" ? 2 : 3)),
            ),
      );
  }, [value, focused]);
  function edit(t) {
    setRaw(t);
    if (t.trim() === "" && optional) {
      setError("");
      onChange(null);
      return;
    }
    const v = Number(t);
    const invalid =
      Math.abs(v) > 1e9 ||
      t.trim() === "" ||
      !Number.isFinite(v) ||
      (min !== undefined && v < min) ||
      (max !== undefined && v > max);
    if (invalid) {
      setError(
        `Enter ${min !== undefined ? `at least ${min}` : "a number"}${max !== undefined ? ` and at most ${max}` : ""}. Results keep the last valid value.`,
      );
      return;
    }
    setError("");
    onChange(v);
  }
  return (
    <div className="input-wrap">
      <div className={`number-field ${error ? "invalid" : ""}`}>
        <ModelInput
          type="text"
          inputMode="decimal"
          aria-label={label}
          aria-invalid={!!error}
          value={raw}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setError("");
          }}
          onChange={(e) => edit(e.target.value)}
        />
        <span aria-hidden="true">
          {unit === "pct"
            ? "%"
            : unit === "multiple"
              ? "×"
              : unit === "price"
                ? "$"
                : "m"}
        </span>
      </div>
      {error && (
        <small className="input-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
// FY2024 reference for FY2025 YoY. Greenbrook was owned only from
// Dec 9, 2024, so any FY2024 figure that includes it is not comparable.
function priorValue(scope, key) {
  if (scope === "gb") return { nm: true };
  if (scope === "ns") return segment(seed.prior.ns)[key];
  if (key === "corporate") return seed.prior.corporate;
  if (key === "da") return seed.prior.da;
  if (
    [
      "revenue",
      "cogs",
      "gp",
      "margin",
      "ns.opex",
      "gb.opex",
      "opex",
      "op",
      "opMargin",
      "ebitda",
      "ebitdaMargin",
    ].includes(key)
  )
    return { nm: true };
  return undefined;
}
function forecastYoy(scope, key, unit, y, results) {
  const at = (yr) => getAt(scope ? results[yr][scope] : results[yr], key);
  const prev = y === 2025 ? priorValue(scope, key) : at(y - 1);
  if (prev && typeof prev === "object") return prev;
  return yoyChange(at(y), prev, unit === "pct" ? "margin" : key);
}
// Per-browser $m / % YoY entry preference for forecast inputs.
function useStoredModes(storageKey) {
  const [modes, setModes] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  });
  const set = (id, v) =>
    setModes((prev) => {
      const next = { ...prev, [id]: v };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* preference is optional */
      }
      return next;
    });
  return [modes, set];
}
// Sticky table headers. A horizontal scroll container stops `position:
// sticky` from tracking the page, so tables that fit their width drop the
// scroll container (class "fits") and freeze their header under the summary
// bar; tables that are wider (e.g. expanded quarters) keep side scrolling.
function useStickyTableHeaders() {
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      clearTimeout(frame);
      frame = setTimeout(() => {
        const bar = document.querySelector(".summary-bar");
        const barStyle = bar && getComputedStyle(bar);
        document.documentElement.style.setProperty(
          "--summary-h",
          `${bar && barStyle.position === "sticky" ? bar.offsetHeight : 0}px`,
        );
        for (const box of document.querySelectorAll(".table-scroll")) {
          const table = box.querySelector("table");
          if (!table) continue;
          box.classList.toggle(
            "fits",
            table.offsetWidth <= box.clientWidth + 1,
          );
          const head = table.querySelector("thead");
          if (head)
            table.style.setProperty("--head-h", `${head.offsetHeight}px`);
        }
      }, 30);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    const mo = new MutationObserver(measure);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(frame);
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
}
function TableScroll({ className = "", children, ...rest }) {
  // Wide tables become their own scroll area (capped to the screen height),
  // so their header stays frozen while scrolling in either direction.
  return (
    <div className={`table-scroll ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
function YearHead({
  first = "Metric",
  sub = true,
  shares = false,
  notes = false,
}) {
  const readOnly = useContext(ReadOnlyContext);
  return (
    <thead>
      <tr>
        <th scope="col">{first}</th>
        {YEARS.map((y) => (
          <th scope="col" key={y} className={y === 2025 ? "history" : ""}>
            {yearLabel(y)}
            {sub && (
              <small>
                {y === 2025
                  ? shares
                    ? "Reported annual average"
                    : "Reference"
                  : y === 2026
                    ? readOnly
                      ? "Scenario estimate"
                      : "Editable estimate"
                    : shares
                      ? "Average share estimate"
                      : "Your forecast"}
              </small>
            )}
          </th>
        ))}
        {notes && (
          <th scope="col" className="notes-column">
            Notes
          </th>
        )}
      </tr>
    </thead>
  );
}
function SourceNote({ year, metric }) {
  return (
    <p className="source-note">
      {year === 2026 &&
      ["basic", "diluted", "effectiveDiluted", "basicEPS", "eps"].includes(
        metric,
      ) ? (
        <>
          <a href={SOURCES.prospectus} target="_blank" rel="noreferrer">
            November 2026 prospectus
          </a>
          . Post-offering defaults exclude the underwriters’ option. FY2026
          scenario EPS can use these point-in-time inputs; reported EPS requires
          annual weighted averages.
        </>
      ) : year === 2025 ? (
        <>
          Source:{" "}
          <a href={SOURCES.annual} target="_blank" rel="noreferrer">
            FY2025 Form 10-K <ArrowUpRight />
          </a>
          . Historical figures are read-only.
        </>
      ) : year === 2026 ? (
        <>
          Starts from the{" "}
          <a href={SOURCES.workbook} target="_blank" rel="noreferrer">
            workbook’s FY2026 estimate <ArrowUpRight />
          </a>
          , read November 16, 2026. Your changes apply only to this case.
        </>
      ) : (
        <>
          Calculated from this case’s {year - 1} results and {year} assumptions.
          Initial drivers reproduce the workbook’s annual estimates.
        </>
      )}
    </p>
  );
}
function MetricRow({
  scope = "",
  row,
  results,
  c,
  expanded,
  setExpanded,
  renderInput,
  labelExtra,
  update,
}) {
  const [key, label, description, unit] = row,
    id = `${scope || "company"}-${key.replace(".", "-")}`,
    current = expanded[id],
    isOpen = current !== undefined;
  const toggle = (y) => {
    const close = isOpen && current === y;
    setExpanded((prev) => {
      const out = { ...prev };
      if (close) delete out[id];
      else out[id] = y;
      return out;
    });
  };
  return (
    <>
      <tr
        className={`metric-row ${["profit", "op", "common", "eps", "net", "gp", "opex"].includes(key) ? "total-row" : ""} ${isOpen ? "expanded-row" : ""}`}
      >
        <th scope="row">
          <div className="metric-label-wrap">
            <button
              className="metric-name"
              onClick={() => toggle(current ?? 2028)}
              aria-expanded={isOpen}
              aria-controls={`calc-${id}`}
            >
              <strong>{label}</strong>
            </button>
            <HelpTip
              help={withTip(
                helpFor(scope, key),
                INPUT_TIPS.has(key) || !helpFor(scope, key)
                  ? description
                  : null,
              )}
              label={label}
            />
            {labelExtra}
            <button
              className="calc-affordance"
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => toggle(current ?? 2028)}
            >
              {isOpen ? <CaretDown /> : <CaretRight />}
              <span>{isOpen ? "Hide" : "Explain"}</span>
            </button>
          </div>
        </th>
        {YEARS.map((y) => {
          const custom = renderInput?.(key, y);
          const node =
            custom && custom.node !== undefined ? custom.node : custom;
          return (
            <td key={y} className={y === 2025 ? "history" : ""}>
              {node ?? (
                <button
                  className="metric-value"
                  aria-label={`Explain ${scope ? segNames[scope] + " " : ""}${label} ${y}`}
                  aria-expanded={isOpen && current === y}
                  onClick={() => toggle(y)}
                >
                  {format(
                    getAt(scope ? results[y][scope] : results[y], key),
                    unit,
                  )}
                </button>
              )}
              {!custom?.hideYoy && (
                <YoyNote change={forecastYoy(scope, key, unit, y, results)} />
              )}
            </td>
          );
        })}
        {update && (
          <td className="notes-column">
            <NoteInput
              label={`${scope ? segNames[scope] + " " : ""}${label}`}
              value={c.notes?.[`forecast-${id}`]}
              onChange={(v) => update(`notes.forecast-${id}`, v)}
            />
          </td>
        )}
      </tr>
      {isOpen && (
        <tr id={`calc-${id}`} className="calculation-row">
          <td colSpan={update ? 6 : 5}>
            <div className="calculation-heading">
              <span>
                <Calculator size={17} /> How {label.toLowerCase()} is calculated
              </span>
              <button
                className="icon-button"
                onClick={() => toggle(current)}
                aria-label={`Hide ${label} calculation`}
              >
                <X />
              </button>
            </div>
            <div className="year-tabs" aria-label="Calculation year">
              {YEARS.map((y) => (
                <button
                  key={y}
                  aria-pressed={current === y}
                  onClick={() => {
                    setExpanded((p) => ({ ...p, [id]: y }));
                  }}
                >
                  {yearLabel(y)}
                </button>
              ))}
            </div>
            <Formula
              text={formula(c, results, scope, key, current)}
              resultLabel={label}
            />
            <SourceNote year={current} metric={key} />
          </td>
        </tr>
      )}
    </>
  );
}
// The case menu: the actions you use now and then, kept out of the way of
// Compare. Opens with click or keyboard; Escape or a click outside closes it.
function CaseMenu({ onNew, onDuplicate, onShare, onDelete, canDelete }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null),
    trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (!wrap.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    requestAnimationFrame(() =>
      wrap.current?.querySelector('[role="menuitem"]:not(:disabled)')?.focus(),
    );
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const choose = (action) => () => {
    setOpen(false);
    trigger.current?.focus();
    action();
  };
  const items = [
    ["new", <Plus size={16} />, "New blank case", onNew],
    ["dup", <Copy size={16} />, "Duplicate", onDuplicate],
    onShare && [
      "share",
      <ShareNetwork size={16} />,
      "Sharing settings",
      onShare,
    ],
  ].filter(Boolean);
  return (
    <div
      className="case-menu"
      ref={wrap}
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const all = [
            ...wrap.current.querySelectorAll(
              '[role="menuitem"]:not(:disabled)',
            ),
          ];
          const i = all.indexOf(document.activeElement);
          all[
            (i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length
          ]?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Case <CaretDown size={14} />
      </button>
      {open && (
        <div className="case-menu-list" role="menu" aria-label="Case actions">
          {items.map(([key, icon, label, action]) => (
            <button key={key} role="menuitem" onClick={choose(action)}>
              {icon} {label}
            </button>
          ))}
          <hr />
          <button
            role="menuitem"
            className="danger-item"
            disabled={!canDelete}
            title={canDelete ? undefined : "You need at least one case."}
            onClick={choose(onDelete)}
          >
            <Trash size={16} /> Delete case
          </button>
        </div>
      )}
    </div>
  );
}
function FinishSection({ c, publishControl, onDuplicate, onNewCase }) {
  return (
    <>
      {publishControl && (
        <section id="share" className="model-section finish-section">
          <SectionTitle
            title="8. Share with the community"
            subtitle="Your model is saved to your account. Share it with other members, or keep it private."
          />
          {publishControl(c)}
        </section>
      )}
      <section id="another" className="model-section finish-section">
        <SectionTitle
          title={`${publishControl ? 9 : 8}. Create another model`}
          subtitle="Optional. Build more cases for different scenarios, such as a bull or bear case. Start from a copy of this one, or from scratch."
        />
        <div className="finish-actions">
          <button onClick={onDuplicate}>
            <Copy size={17} /> Copy this case
          </button>
          <button onClick={onNewCase}>
            <Plus size={17} /> Start from scratch
          </button>
        </div>
      </section>
    </>
  );
}
function SectionTitle({ number, title, subtitle, children }) {
  return (
    <header className="section-heading">
      <div>
        {number && <div className="section-kicker">{number}</div>}
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}
function SegmentSection({ s, c, results, update, expanded, setExpanded }) {
  const readOnly = useContext(ReadOnlyContext);
  const [modes, setMode] = useStoredModes("neuronetics-forecast-entry-modes");
  const drivers = {
    revenue: "revenueGrowth",
    sga: "sgaGrowth",
    rd: "rdGrowth",
  };
  const mode2027 = costMethod(c, 2027, s).mode;
  const marginBlocked = [2027, 2028].some(
    (y) => results[y][s].revenue <= 0 && results[y][s].cogs > 0,
  );
  const setCostMode = (m) => {
    for (const y of [2027, 2028])
      if (costMethod(c, y, s).mode !== m)
        update(`costMethods.${y}.${s}.mode`, m);
  };
  // Inputs for FY2027/FY2028; FY2025 is reported and FY2026 comes from the
  // baseline, so those years show calculated values only.
  function renderInput(key, y) {
    if (y < 2027) return null;
    const a = c.forecast[y][s],
      prev = results[y - 1][s][key],
      cur = results[y][s][key],
      label = `${segNames[s]} ${segmentRows.find((r) => r[0] === key)[1]} ${y}`;
    const wrap = (toggle, input, extra) => ({
      node: (
        <div className="entry-cell">
          {!readOnly && toggle}
          {input}
        </div>
      ),
      hideYoy: !!extra,
      extra,
    });
    if (drivers[key]) {
      const canDollars = prev > 0;
      const growthMode = !canDollars || modes[`${s}.${key}.${y}`] !== "dollars";
      const toggle = canDollars && (
        <EntryToggle
          name={label}
          entry={growthMode ? "growth" : "dollars"}
          setEntry={(v) => setMode(`${s}.${key}.${y}`, v)}
        />
      );
      const out = wrap(
        toggle,
        growthMode ? (
          <NumberInput
            key="growth"
            label={`${label} % change from ${y - 1}`}
            value={a[drivers[key]]}
            unit="pct"
            min={-100}
            onChange={(v) => update(`forecast.${y}.${s}.${drivers[key]}`, v)}
          />
        ) : (
          <NumberInput
            key="dollars"
            label={label}
            value={cur}
            min={0}
            onChange={(v) =>
              update(`forecast.${y}.${s}.${drivers[key]}`, (v / prev - 1) * 100)
            }
          />
        ),
        growthMode,
      );
      if (growthMode)
        out.node = (
          <>
            {out.node}
            <small className="yoy-note">= {format(cur)}</small>
          </>
        );
      return out;
    }
    const method = costMethod(c, y, s);
    if (key === "margin" && method.mode === "margin")
      return {
        node: (
          <div className="entry-cell">
            <NumberInput
              label={label}
              value={a.margin}
              unit="pct"
              max={100}
              onChange={(v) => update(`forecast.${y}.${s}.margin`, v)}
            />
          </div>
        ),
      };
    if (key === "cogs" && method.mode === "costs") {
      const growthMode = method.basis === "growth";
      const canGrow = prev > 0;
      const out = wrap(
        canGrow && (
          <EntryToggle
            name={label}
            entry={growthMode ? "growth" : "dollars"}
            setEntry={(v) =>
              update(
                `costMethods.${y}.${s}.basis`,
                v === "growth" ? "growth" : "dollars",
              )
            }
          />
        ),
        growthMode ? (
          <NumberInput
            key="growth"
            label={`${label} % change from ${y - 1}`}
            value={a.costGrowth}
            unit="pct"
            min={-100}
            onChange={(v) => update(`forecast.${y}.${s}.costGrowth`, v)}
          />
        ) : (
          <NumberInput
            key="dollars"
            label={label}
            value={a.cogs}
            min={0}
            onChange={(v) => update(`forecast.${y}.${s}.cogs`, v)}
          />
        ),
        growthMode,
      );
      if (growthMode)
        out.node = (
          <>
            {out.node}
            <small className="yoy-note">= {format(cur)}</small>
          </>
        );
      return out;
    }
    return null;
  }
  return (
    <section id={s} className="model-section">
      <SectionTitle
        title={`${s === "ns" ? "2. NeuroStar" : "3. Greenbrook"} Expenses & Results`}
      />
      <TableScroll>
        <table className="model-table forecast-table">
          <YearHead
            first={`${s === "ns" ? "2" : "3"}. ${segNames[s]} · $m`}
            notes
          />
          <tbody>
            {segmentRows.map((row) => (
              <MetricRow
                key={row[0]}
                scope={s}
                row={row}
                c={c}
                results={results}
                expanded={expanded}
                setExpanded={setExpanded}
                renderInput={renderInput}
                update={update}
                labelExtra={
                  row[0] === "cogs" &&
                  !readOnly && (
                    <CostModeToggle
                      segmentName={`${segNames[s]} FY2027–FY2028`}
                      mode={mode2027}
                      marginDisabled={marginBlocked}
                      onChange={setCostMode}
                    />
                  )
                }
              />
            ))}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}
// Lays out simple "a + b − c = d" calculations as stacked lines; anything
// else (multiplication, division, bracketed amounts) stays a sentence.
// Brackets inside labels, like "income (loss)", are fine.
function Formula({ text, resultLabel }) {
  const eq = text.indexOf(" = ");
  const lhs = eq > 0 ? text.slice(0, eq) : "";
  const simple =
    lhs &&
    /^−?\$/.test(lhs) &&
    !/[×÷]/.test(lhs) &&
    !/\(\s*[−-]?\$/.test(lhs) &&
    / [+−] −?\$/.test(lhs);
  if (!simple) return <p className="formula">{text}</p>;
  const rest = text.slice(eq + 3);
  const stop = rest.search(/\.(\s|$)/);
  const rhs = stop >= 0 ? rest.slice(0, stop) : rest;
  const note = stop >= 0 ? rest.slice(stop + 1).trim() : "";
  const split = (t) => {
    const m = t.match(/^(−?\$?[\d,.]+[m%]?)\s*(.*)$/);
    return m ? [m[1], m[2]] : ["", t];
  };
  const parts = lhs.split(/ ([+−]) (?=−?\$)/);
  const lines = [{ op: "", term: parts[0] }];
  for (let i = 1; i < parts.length; i += 2)
    lines.push({ op: parts[i], term: parts[i + 1] });
  const [total, totalLabel] = split(rhs.replace(/,.*$/, ""));
  const qualifier = rhs.includes(",")
    ? rhs.slice(rhs.indexOf(",") + 1).trim()
    : "";
  return (
    <div className="formula-stack">
      <table>
        <tbody>
          {lines.map(({ op, term }, i) => {
            const [amount, label] = split(term);
            return (
              <tr key={i}>
                <td className="op">{op}</td>
                <td>{label}</td>
                <td className="amount">{amount}</td>
              </tr>
            );
          })}
          <tr className="total">
            <td className="op">=</td>
            <td>{totalLabel || resultLabel || "Result"}</td>
            <td className="amount">{total}</td>
          </tr>
        </tbody>
      </table>
      {(qualifier || note) && (
        <p className="formula-note">
          {[qualifier && qualifier[0].toUpperCase() + qualifier.slice(1), note]
            .filter(Boolean)
            .join(". ")
            .replace(/\.?$/, ".")}
        </p>
      )}
    </div>
  );
}
const ENTRY_KEY = "neuronetics-baseline-entry-modes";
function yoyChange(cur, prev, key) {
  if (!Number.isFinite(cur) || !Number.isFinite(prev)) return null;
  if (["margin", "opMargin", "ebitdaMargin"].includes(key))
    return { pts: cur - prev };
  if (prev === 0) return cur === 0 ? null : { nm: true };
  if ((prev < 0 && cur > 0) || (prev > 0 && cur < 0)) return { nm: true };
  return { pct: ((cur - prev) / Math.abs(prev)) * 100 };
}
function YoyNote({ change }) {
  if (!change) return null;
  const sign = (v) => (v > 0.05 ? "+" : "");
  const text = change.nm
    ? "N/M"
    : change.pts !== undefined
      ? `${sign(change.pts)}${format(change.pts, "pct").replace("%", "")} pp`
      : `${sign(change.pct)}${format(change.pct, "pct")}`;
  return <small className="yoy-note">{text} YoY</small>;
}
function EntryToggle({ entry, setEntry, name, from = "the prior year" }) {
  return (
    <span
      className="cost-mode-toggle entry-toggle"
      role="group"
      aria-label={`Enter ${name} as`}
    >
      {[
        ["dollars", "$m", `Enter ${name} in millions of dollars`],
        ["growth", "% YoY", `Enter ${name} as % change from ${from}`],
      ].map(([value, text, title]) => (
        <button
          key={value}
          type="button"
          title={title}
          aria-label={title}
          aria-pressed={entry === value}
          onClick={() => setEntry(value)}
        >
          {text}
        </button>
      ))}
    </span>
  );
}
function TaxModeToggle({ mode, onChange }) {
  return (
    <span
      className="cost-mode-toggle"
      role="group"
      aria-label="Enter income taxes for FY2027–FY2028 as"
    >
      {[
        ["dollars", "$", "Enter taxes as a dollar amount"],
        ["rate", "%", "Enter taxes as a rate on positive pretax profit"],
      ].map(([value, text, title]) => (
        <button
          key={value}
          type="button"
          title={title}
          aria-label={title}
          aria-pressed={mode === value}
          onClick={() => mode !== value && onChange(value)}
        >
          {text}
        </button>
      ))}
    </span>
  );
}
function CostModeToggle({ segmentName, mode, marginDisabled, onChange }) {
  return (
    <span
      className="cost-mode-toggle"
      role="group"
      aria-label={`${segmentName} cost input`}
    >
      {[
        ["costs", "$", "Enter Q4 cost of revenues in dollars"],
        ["margin", "%", "Enter Q4 gross margin percentage"],
      ].map(([value, text, title]) => (
        <button
          key={value}
          type="button"
          title={
            value === "margin" && marginDisabled
              ? "Enter positive Q4 revenues to use gross margin"
              : title
          }
          aria-label={title}
          aria-pressed={mode === value}
          disabled={value === "margin" && marginDisabled}
          onClick={() => mode !== value && onChange(value)}
        >
          {text}
        </button>
      ))}
    </span>
  );
}
const setupSteps = [
  [
    "baseline",
    "Set your 2026 starting point",
    "Edit Q4 to complete the full year. Expand either year to see its quarters.",
  ],
  [
    "ns",
    "Set NeuroStar assumptions",
    "Enter FY2027 and FY2028 NeuroStar revenue, COGS/GM %, SG&A, R&D expenses",
  ],
  [
    "gb",
    "Set Greenbrook assumptions",
    "Enter FY2027 and FY2028 Greenbrook revenue, COGS/GM %, SG&A, R&D expenses",
  ],
  [
    "combined",
    "Set consolidated earnings assumptions",
    "Enter FY2027 and FY2028 consolidated unallocated G&A, D&A, interest, and other expense estimates",
  ],
  [
    "shares",
    "Set share count assumptions",
    "Enter FY2027 and FY2028 outstanding/FD share count estimates",
  ],
  [
    "valuation",
    "Choose a metric, multiple, and year",
    "Choose from revenue, operating profit, EBITDA, net income, or EPS; choose a year and select a multiple to get your share price target",
  ],
  [
    "peers",
    "Get your price target & compare with peers",
    "Review your price target and see how it compares with peers",
  ],
  [
    "share",
    "Share with the community or keep private",
    "Select share with community if you would like to share with the community. Choose how much you share.",
  ],
  [
    "another",
    "Create another model (optional)",
    "Option to create multiple models for different scenarios; build from scratch or create from a copy",
  ],
];
function SetupGuide() {
  return (
    <section id="setup" className="setup-guide" aria-labelledby="setup-title">
      <div className="setup-heading">
        <h2 id="setup-title">Steps to build your model</h2>
      </div>
      <ol className="setup-steps">
        {setupSteps.map(([id, title, description], index) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="step-link"
              onClick={() => {
                if (id === "baseline") {
                  const details = document.querySelector("#baseline > details");
                  if (details) details.open = true;
                }
              }}
            >
              <span className="step-number">{index + 1}</span>
              <span>
                <strong>{title}</strong>
                <span className="step-description">{description}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
      <div className="compare-howto">
        <h3>How to compare two cases</h3>
        <ol>
          <li>
            Make a second case: open <strong>Case</strong> and choose{" "}
            <strong>Duplicate</strong> (or <strong>New blank case</strong>),
            then change the assumptions you want to test.
          </li>
          <li>
            Select <strong>Compare</strong> at the top. Pick Case A and Case B,
            and the year you want explained.
          </li>
          <li>
            Keep <strong>Use Case A’s valuation settings for both cases</strong>{" "}
            ticked to see only the effect of your operating assumptions. Untick
            it to compare each case’s own price target.
          </li>
          <li>
            Read the results side by side, then open{" "}
            <strong>What moved shareholder profit?</strong> to see which
            assumptions drove the difference.
          </li>
        </ol>
        <p className="setup-tip">
          Tip: click any result in the model to open or hide its calculation.
        </p>
      </div>
    </section>
  );
}
function Baseline({ c, update, results }) {
  const readOnly = useContext(ReadOnlyContext);
  const [quarters, setQuarters] = useState({ 2025: false, 2026: false });
  const [explain, setExplain] = useState(null);
  const [entryModes, setEntryModes] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ENTRY_KEY) || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  });
  const setEntry = (path, v) =>
    setEntryModes((prev) => {
      const next = { ...prev, [path]: v };
      try {
        localStorage.setItem(ENTRY_KEY, JSON.stringify(next));
      } catch {
        /* preference is optional */
      }
      return next;
    });
  const groups = [
    ...["gb", "ns"].map((s) => ({
      name: segNames[s],
      scope: s,
      rows: ["revenue", "cogs", "gp", "margin", "sga", "rd", "profit"].map(
        (k) => ({
          path: `${s}.${k}`,
          key: k,
          label: segmentRows.find((r) => r[0] === k)[1],
        }),
      ),
    })),
    {
      name: "Consolidated",
      rows: [
        ...["revenue", "cogs", "gp", "margin"].map((k) => ({
          path: `combined.${k}`,
          key: k,
          combined: true,
          label: consolidatedRows.find((r) => r[0] === k)[1],
        })),
        ...[
          "corporate",
          ...(usesAdjustment(results) ? ["adjustment"] : []),
        ].map((k) => ({
          path: k,
          label: consolidatedRows.find((r) => r[0] === k)[1],
        })),
        ...[
          ["opex", "Total operating expenses"],
          ["op", "Income (loss) from operations"],
          ["opMargin", "Operating margin"],
        ].map(([k, label]) => ({
          path: `combined.${k}`,
          key: k,
          combined: true,
          label,
        })),
        { path: "da", label: "Depreciation & amortization" },
        ...[
          ["ebitda", "EBITDA"],
          ["ebitdaMargin", "EBITDA margin"],
        ].map(([k, label]) => ({
          path: `combined.${k}`,
          key: k,
          combined: true,
          label,
        })),
        ...["interest", "debtLoss", "other", "tax", "nci"].map((k) => ({
          path: k,
          label: consolidatedRows.find((r) => r[0] === k)[1],
        })),
      ],
    },
  ];
  const quarterToggle = (y) => (
    <button
      type="button"
      className="year-toggle"
      aria-expanded={quarters[y]}
      onClick={() => setQuarters((p) => ({ ...p, [y]: !p[y] }))}
      aria-label={`${quarters[y] ? "Hide" : "Show"} ${y} quarters`}
      title={`${quarters[y] ? "Collapse" : "Expand"} ${y} quarters`}
    >
      <span className="outline-box" aria-hidden="true">
        {quarters[y] ? "−" : "+"}
      </span>
    </button>
  );
  const columnCount = 2 + (quarters[2025] ? 5 : 1) + (quarters[2026] ? 5 : 2);
  return (
    <section id="baseline" className="baseline">
      <details open>
        <summary>
          <div>
            <h2>1. 2026 Baseline</h2>
          </div>
          <span className="summary-action">
            Starting figures <CaretDown />
          </span>
        </summary>
        <div className="baseline-body">
          <p className="table-note">
            {readOnly
              ? "This baseline adds the published Q4 2026 estimates to reported Q1–Q3 actuals."
              : "Fill in your Q4 2026 results to calculate the FY2026 baseline. We add your Q4 estimates to reported Q1–Q3 actuals."}{" "}
            All figures below are in millions of dollars, except gross margin
            (%).
          </p>
          <p className="baseline-scroll-hint">
            Swipe across to edit Q4 and see the full-year total →
          </p>
          <TableScroll
            className="baseline-scroll"
            tabIndex={0}
            role="region"
            aria-label="2025 and 2026 starting figures; scroll horizontally to see expanded quarters"
          >
            <table className="model-table baseline-table">
              <thead>
                <tr className="header-row">
                  <th scope="col">1. 2026 Baseline · $m</th>
                  {quarters[2025] &&
                    [1, 2, 3, 4].map((q) => (
                      <th key={q} scope="col">
                        Q{q} 2025
                        <small>{q === 4 ? "Actual · derived" : "Actual"}</small>
                      </th>
                    ))}
                  <th scope="col" className="annual-column">
                    <span className="header-label">
                      {quarterToggle(2025)}
                      FY2025
                    </span>
                    <small>Full-year actual</small>
                  </th>
                  {quarters[2026] &&
                    [1, 2, 3].map((q) => (
                      <th key={q} scope="col">
                        Q{q} 2026<small>Actual</small>
                      </th>
                    ))}
                  <th scope="col" className="editable-column">
                    <span className="header-label">
                      {quarterToggle(2026)}
                      Q4 2026E
                    </span>
                    <small>
                      {readOnly ? "Published estimate" : "Your estimate · edit"}
                    </small>
                  </th>
                  <th scope="col" className="annual-column">
                    FY2026E<small>Calculated total</small>
                  </th>
                  <th scope="col" className="notes-column">
                    Notes
                  </th>
                </tr>
              </thead>
              {groups.map((group) => (
                <tbody key={group.name} aria-label={`${group.name} baseline`}>
                  <tr className="baseline-group">
                    <th scope="rowgroup" colSpan={columnCount}>
                      <span>{group.name}</span>
                    </th>
                  </tr>
                  {group.rows.map((g) => {
                    const total = getAt(results[2026], g.path),
                      ytd = getAt(seed.nineMonths, g.path),
                      min = ["other", "tax", "nci", "adjustment"].includes(
                        g.path,
                      )
                        ? undefined
                        : 0;
                    const s = group.scope,
                      key = g.key,
                      noteId = `baseline-${g.path.replace(/\./g, "-")}`;
                    const method = s ? costMethod(c, 2026, s).mode : "costs";
                    const q4 = s ? baselineQuarter(c, s) : null;
                    const unit = [
                      "margin",
                      "opMargin",
                      "ebitdaMargin",
                    ].includes(key)
                      ? "pct"
                      : "money";
                    const derived =
                      g.combined ||
                      ["gp", "margin", "cogs", "profit"].includes(key);
                    const editable =
                      g.combined || key === "gp" || key === "profit"
                        ? false
                        : key === "margin"
                          ? method === "margin" && q4.revenue > 0
                          : key === "cogs"
                            ? method === "costs"
                            : true;
                    const periods = [
                      ...(quarters[2025]
                        ? [1, 2, 3, 4].map((q) => ({
                            id: `2025q${q}`,
                            label: `Q${q} 2025`,
                            raw: quarterly[2025][q],
                            history: true,
                          }))
                        : []),
                      {
                        id: "2025",
                        label: "FY2025",
                        raw: results[2025],
                        history: true,
                        annual: true,
                      },
                      ...(quarters[2026]
                        ? [1, 2, 3].map((q) => ({
                            id: `2026q${q}`,
                            label: `Q${q} 2026`,
                            raw: quarterly[2026][q],
                            history: true,
                          }))
                        : []),
                      {
                        id: "q4",
                        label: "Q4 2026",
                        raw: s
                          ? { [s]: q4 }
                          : g.combined
                            ? {
                                ns: baselineQuarter(c, "ns"),
                                gb: baselineQuarter(c, "gb"),
                                corporate:
                                  results[2026].corporate -
                                  seed.nineMonths.corporate,
                                adjustment:
                                  results[2026].adjustment -
                                  seed.nineMonths.adjustment,
                                da: results[2026].da - seed.nineMonths.da,
                              }
                            : null,
                      },
                      {
                        id: "2026",
                        label: "FY2026",
                        raw: results[2026],
                        annual: true,
                      },
                    ];
                    const valueFor = (p) =>
                      g.combined
                        ? combinedValue(p.raw, key)
                        : s
                          ? segment(p.raw[s])[key]
                          : p.id === "q4"
                            ? total - ytd
                            : getAt(p.raw, g.path);
                    const prevQ4 = g.combined
                      ? combinedValue(quarterly[2025][4], key)
                      : s
                        ? segment(quarterly[2025][4][s])[key]
                        : getAt(quarterly[2025][4], g.path);
                    const q4Value = valueFor(
                      periods.find((x) => x.id === "q4"),
                    );
                    const q4Change = yoyChange(q4Value, prevQ4, key);
                    const canGrow =
                      !readOnly && editable && key !== "margin" && prevQ4 > 0;
                    const growthEntry =
                      canGrow && entryModes[g.path] === "growth";
                    // YoY for reported periods: Q1–Q3 2026 vs the same 2025
                    // quarter, FY2025 vs FY2024. No 2024 quarters are stored,
                    // and Greenbrook was only owned from December 9, 2024.
                    const historyChange = (p) => {
                      const q = p.id.match(/^2026q(\d)$/);
                      if (q)
                        return yoyChange(
                          valueFor(p),
                          valueFor({ raw: quarterly[2025][q[1]] }),
                          key,
                        );
                      if (p.id !== "2025") return null;
                      if (s === "gb" || g.combined) return { nm: true };
                      const prior = s
                        ? segment(seed.prior[s])[key]
                        : g.path === "corporate" || g.path === "da"
                          ? seed.prior[g.path]
                          : undefined;
                      return yoyChange(valueFor(p), prior, key);
                    };
                    const selected =
                      explain?.path === g.path
                        ? periods.find((p) => p.id === explain.period)
                        : null;
                    const toggle = (period) =>
                      setExplain((p) =>
                        p?.path === g.path && p?.period === period
                          ? null
                          : { path: g.path, period },
                      );
                    const explainText = (p) => {
                      const money = (v) => format(v, "money");
                      if (g.combined) {
                        const a = segment(p.raw.ns),
                          b = segment(p.raw.gb),
                          total = combinedValue(p.raw, key);
                        if (key === "opex")
                          return `${money(a.sga)} NeuroStar SG&A + ${money(a.rd)} NeuroStar R&D + ${money(b.sga)} Greenbrook SG&A + ${money(b.rd)} Greenbrook R&D + ${money(p.raw.corporate)} unallocated G&A${p.raw.adjustment ? ` + ${money(p.raw.adjustment)} adjustment` : ""} = ${money(total)} total operating expenses.`;
                        if (key === "op")
                          return `${money(combinedValue(p.raw, "gp"))} gross profit − ${money(combinedValue(p.raw, "opex"))} total operating expenses = ${money(total)} income (loss) from operations.`;
                        if (key === "ebitda")
                          return `${money(combinedValue(p.raw, "op"))} income (loss) from operations + ${money(p.raw.da ?? 0)} depreciation & amortization = ${money(total)} EBITDA.`;
                        if (key === "ebitdaMargin")
                          return total == null
                            ? "EBITDA margin is not meaningful when revenues are zero."
                            : `${money(combinedValue(p.raw, "ebitda"))} EBITDA ÷ ${money(combinedValue(p.raw, "revenue"))} revenues = ${format(total, "pct")} EBITDA margin.`;
                        if (key === "opMargin")
                          return total == null
                            ? "Operating margin is not meaningful when revenues are zero."
                            : `${money(combinedValue(p.raw, "op"))} income (loss) from operations ÷ ${money(combinedValue(p.raw, "revenue"))} revenues = ${format(total, "pct")} operating margin.`;
                        if (key === "margin")
                          return total == null
                            ? "Gross margin is not meaningful when revenues are zero."
                            : `${money(combinedValue(p.raw, "gp"))} combined gross profit ÷ ${money(combinedValue(p.raw, "revenue"))} combined revenues = ${format(total, "pct")} gross margin.`;
                        const name = {
                          revenue: "revenues",
                          cogs: "cost of revenues",
                          gp: "gross profit",
                        }[key];
                        return `${money(a[key])} NeuroStar + ${money(b[key])} Greenbrook = ${money(total)} total ${name}.`;
                      }
                      const r = segment(p.raw[s]);
                      if (key === "profit")
                        return `${money(r.gp)} gross profit − ${money(r.sga)} SG&A − ${money(r.rd)} R&D = ${money(r.profit)} segment profit (loss), before unallocated corporate G&A.`;
                      if (key === "gp")
                        return `${money(r.revenue)} revenues − ${money(r.cogs)} cost of revenues = ${money(r.gp)} gross profit.`;
                      if (key === "margin")
                        return r.revenue > 0
                          ? `${money(r.gp)} gross profit ÷ ${money(r.revenue)} revenues = ${format(r.margin, "pct")} gross margin.`
                          : "Gross margin is not meaningful when revenues are zero.";
                      if (p.id === "2026")
                        return `${money(seed.nineMonths[s].cogs)} Q1–Q3 actual costs + ${money(q4.cogs)} Q4 estimate = ${money(r.cogs)} full-year cost of revenues.`;
                      if (p.id === "q4" && method === "margin")
                        return `${money(r.revenue)} Q4 revenues × (100% − ${format(r.margin, "pct")} gross margin) = ${money(r.cogs)} Q4 cost of revenues.`;
                      return `${money(r.revenue)} revenues − ${money(r.cogs)} cost of revenues = ${money(r.gp)} gross profit. Cost of revenues is ${p.id === "q4" ? "your Q4 estimate" : "the reported figure"}.`;
                    };
                    return (
                      <React.Fragment key={g.path}>
                        <tr
                          className={
                            key === "gp" || key === "opex" || key === "ebitda"
                              ? "baseline-subtotal"
                              : key === "profit" || key === "op"
                                ? "baseline-subtotal baseline-profit"
                                : undefined
                          }
                        >
                          <th scope="row">
                            <span className="row-label">
                              {derived ? (
                                <button
                                  className="baseline-result"
                                  aria-expanded={!!selected}
                                  onClick={() => toggle("q4")}
                                >
                                  {g.label}
                                  <CaretDown size={13} />
                                </button>
                              ) : (
                                g.label
                              )}
                              <HelpTip
                                help={helpFor(s, key || g.path)}
                                label={g.label}
                              />
                              {key === "cogs" && s && !readOnly && (
                                <CostModeToggle
                                  segmentName={group.name}
                                  mode={method}
                                  marginDisabled={
                                    q4.revenue <= 0 && q4.cogs > 0
                                  }
                                  onChange={(m) =>
                                    update(`costMethods.2026.${s}.mode`, m)
                                  }
                                />
                              )}
                            </span>
                          </th>
                          {periods.map((p) => (
                            <td
                              key={p.id}
                              className={`${p.history ? "history" : ""} ${p.annual ? "annual-column" : p.id === "q4" ? "editable-column" : ""}`}
                            >
                              {p.id === "q4" && editable ? (
                                <div className="entry-cell">
                                  {canGrow && (
                                    <EntryToggle
                                      name={`Q4 2026 ${group.name} ${g.label}`}
                                      from="Q4 2025"
                                      entry={growthEntry ? "growth" : "dollars"}
                                      setEntry={(v) => setEntry(g.path, v)}
                                    />
                                  )}
                                  {growthEntry ? (
                                    <NumberInput
                                      key="growth"
                                      label={`Q4 2026 ${group.name} ${g.label} % change from Q4 2025`}
                                      value={q4Change.pct}
                                      unit="pct"
                                      min={min === 0 ? -100 : undefined}
                                      onChange={(v) =>
                                        update(
                                          `base.${g.path}`,
                                          ytd +
                                            prevQ4 +
                                            (Math.abs(prevQ4) * v) / 100,
                                        )
                                      }
                                    />
                                  ) : (
                                    <NumberInput
                                      key="dollars"
                                      label={`Q4 2026 ${group.name} ${g.label}`}
                                      value={valueFor(p)}
                                      unit={unit}
                                      min={key === "margin" ? undefined : min}
                                      max={key === "margin" ? 100 : undefined}
                                      onChange={(v) =>
                                        update(
                                          `base.${g.path}`,
                                          key === "margin" ? v : ytd + v,
                                        )
                                      }
                                    />
                                  )}
                                </div>
                              ) : derived ? (
                                <button
                                  className="baseline-result"
                                  aria-label={`Explain ${group.name} ${g.label} ${p.label}`}
                                  aria-expanded={selected?.id === p.id}
                                  onClick={() => toggle(p.id)}
                                >
                                  {format(valueFor(p), unit)}
                                </button>
                              ) : (
                                format(valueFor(p), unit)
                              )}
                              {p.id === "q4" &&
                                key === "margin" &&
                                method === "margin" &&
                                q4.revenue <= 0 && (
                                  <small>Enter Q4 revenues first.</small>
                                )}
                              {p.id === "q4" && editable && growthEntry ? (
                                <small className="yoy-note">
                                  = {format(valueFor(p), unit)} · Q4 2025{" "}
                                  {format(prevQ4, unit)}
                                </small>
                              ) : p.id === "q4" ? (
                                <>
                                  <YoyNote change={q4Change} />
                                </>
                              ) : p.id === "2026" ? (
                                <YoyNote
                                  change={yoyChange(
                                    valueFor(p),
                                    valueFor(
                                      periods.find((x) => x.id === "2025"),
                                    ),
                                    key,
                                  )}
                                />
                              ) : (
                                <YoyNote change={historyChange(p)} />
                              )}
                            </td>
                          ))}
                          <td className="notes-column">
                            <NoteInput
                              label={`${group.name} ${g.label}`}
                              value={c.notes?.[noteId]}
                              onChange={(v) => update(`notes.${noteId}`, v)}
                            />
                          </td>
                        </tr>
                        {selected && (
                          <tr>
                            <td
                              colSpan={columnCount}
                              className="baseline-calculation"
                            >
                              <strong>
                                {group.name} · {g.label} · {selected.label}
                              </strong>
                              <Formula
                                text={explainText(selected)}
                                resultLabel={g.label}
                              />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              ))}
            </table>
          </TableScroll>
          <p className="table-note">
            Click + beside FY2025 or Q4 2026E to show that year’s quarters;
            scroll across the table if needed. Historical figures stay fixed.
            Share inputs are set in <a href="#shares">Shares & EPS</a>;
            quarterly share counts are not added together.
          </p>
          {c.base.taxMode === "rate" && (
            <p className="table-note">
              2026 tax currently uses your {format(c.base.taxRate, "pct")} rate
              on positive profit before tax. Editing the Q4 tax figure switches
              2026 tax to a dollar amount.
            </p>
          )}
          <details className="quarter-note">
            <summary>
              How the historical quarters are calculated <CaretDown />
            </summary>
            <p>
              Q4 2025 is the reported full year minus the first three quarters.
              Segment figures use the company’s recast reporting basis; Q1 is
              derived from six-month totals minus Q2. Figures are converted from
              thousands to millions. The reconciliation adjustment captures any
              difference between segment costs plus unallocated G&A and reported
              operating expenses.
            </p>
            <p>
              Sources:{" "}
              <a href={SOURCES.annual} target="_blank" rel="noreferrer">
                2025 annual report
              </a>
              ,{" "}
              <a
                href="https://www.sec.gov/Archives/edgar/data/1227636/000110465926094078/stim-20260630x10q.htm"
                target="_blank"
                rel="noreferrer"
              >
                June 2026 report
              </a>{" "}
              and{" "}
              <a href={SOURCES.quarterly} target="_blank" rel="noreferrer">
                September 2026 report
              </a>
              . Starting Q4 estimates come from the read-only workbook; your
              saved edits are kept.
            </p>
          </details>
        </div>
      </details>
    </section>
  );
}
function Consolidated({ c, results, update, expanded, setExpanded }) {
  const readOnly = useContext(ReadOnlyContext);
  const [modes, setMode] = useStoredModes("neuronetics-forecast-entry-modes");
  function renderInput(key, y) {
    // FY2026 is set in the 2026 Baseline (Q1–Q3 actuals + Q4 estimate).
    if (y < 2027) return null;
    if (key === "corporate") {
      const prev = results[y - 1].corporate,
        cur = results[y].corporate;
      const canDollars = prev > 0;
      const growthMode = !canDollars || modes[`corporate.${y}`] !== "dollars";
      return {
        node: (
          <>
            <div className="entry-cell">
              {!readOnly && canDollars && (
                <EntryToggle
                  name={`Unallocated G&A ${y}`}
                  entry={growthMode ? "growth" : "dollars"}
                  setEntry={(v) => setMode(`corporate.${y}`, v)}
                />
              )}
              {growthMode ? (
                <NumberInput
                  key="growth"
                  value={c.forecast[y].corporateGrowth}
                  min={-100}
                  label={`Unallocated G&A ${y} % change from ${y - 1}`}
                  unit="pct"
                  onChange={(v) => update(`forecast.${y}.corporateGrowth`, v)}
                />
              ) : (
                <NumberInput
                  key="dollars"
                  value={cur}
                  min={0}
                  label={`Unallocated G&A ${y}`}
                  onChange={(v) =>
                    update(
                      `forecast.${y}.corporateGrowth`,
                      (v / prev - 1) * 100,
                    )
                  }
                />
              )}
            </div>
            {growthMode && <small className="yoy-note">= {format(cur)}</small>}
          </>
        ),
        hideYoy: growthMode,
      };
    }
    const root = y === 2026 ? "base" : `forecast.${y}`;
    if (
      [
        "da",
        "interest",
        "debtLoss",
        "other",
        "tax",
        "nci",
        "adjustment",
      ].includes(key)
    ) {
      if (key === "tax" && getAt(c, `${root}.taxMode`) === "rate")
        return {
          node: (
            <>
              <div className="entry-cell">
                <NumberInput
                  label={`Tax rate ${y}`}
                  unit="pct"
                  min={0}
                  max={100}
                  value={getAt(c, `${root}.taxRate`)}
                  onChange={(v) => update(`${root}.taxRate`, v)}
                />
              </div>
              <small className="yoy-note">= {format(results[y].tax)}</small>
            </>
          ),
          hideYoy: true,
        };
      return (
        <NumberInput
          value={getAt(c, `${root}.${key}`)}
          label={`${consolidatedRows.find((r) => r[0] === key)[1]} ${y}`}
          min={["interest", "debtLoss"].includes(key) ? 0 : undefined}
          onChange={(v) => update(`${root}.${key}`, v)}
        />
      );
    }
    return null;
  }
  return (
    <section id="combined" className="model-section">
      <SectionTitle title="4. Consolidated Expenses & Results" />
      <div className="results-heading">
        <h3>Consolidated income statement</h3>
        <span>Annual amounts · $m</span>
      </div>
      <TableScroll>
        <table className="model-table">
          <YearHead first="4. Consolidated · $m" notes />
          <tbody>
            {consolidatedRows
              .filter(
                ([key]) => key !== "adjustment" || usesAdjustment(results),
              )
              .map((row) => (
                <MetricRow
                  key={row[0]}
                  row={row}
                  c={c}
                  results={results}
                  expanded={expanded}
                  setExpanded={setExpanded}
                  renderInput={renderInput}
                  update={update}
                  labelExtra={
                    row[0] === "tax" &&
                    !readOnly && (
                      <TaxModeToggle
                        mode={c.forecast[2027].taxMode}
                        onChange={(m) => {
                          for (const r of ["forecast.2027", "forecast.2028"])
                            if (getAt(c, `${r}.taxMode`) !== m)
                              update(`${r}.taxMode`, m);
                        }}
                      />
                    )
                  }
                />
              ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="table-note">
        Unallocated G&A appears once in total operating expenses. The 2025 and
        nine-month 2026 filings disclose no transactions between the reportable
        segments. Tax-rate mode is annual; it can differ from the workbook’s
        quarterly tax method.
      </p>
    </section>
  );
}
function Shares({ c, results, update, expanded, setExpanded }) {
  return (
    <section id="shares" className="model-section">
      <SectionTitle title="5. Earnings per share" />
      <TableScroll>
        <table className="model-table">
          <YearHead first="5. EPS · shares in m, EPS in $" shares notes />
          <tbody>
            {shareRows.map((row) => (
              <MetricRow
                key={row[0]}
                row={row}
                c={c}
                results={results}
                expanded={expanded}
                setExpanded={setExpanded}
                update={update}
                renderInput={(key, y) => {
                  if (y === 2025 || !["basic", "diluted"].includes(key))
                    return null;
                  const root = y === 2026 ? "base" : `forecast.${y}`;
                  return (
                    <NumberInput
                      unit="shares"
                      label={`${row[1]} ${y}`}
                      min={
                        key === "diluted" ? getAt(c, `${root}.basic`) : 0.000001
                      }
                      value={getAt(c, `${root}.${key}`)}
                      onChange={(v) => update(`${root}.${key}`, v)}
                    />
                  );
                }}
              />
            ))}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}
function Seg({ value, options, onChange, label }) {
  const readOnly = useContext(ReadOnlyContext);
  return (
    <span
      className="cost-mode-toggle seg-toggle"
      role="group"
      aria-label={label}
    >
      {options.map(([v, text, title]) => (
        <button
          key={v}
          type="button"
          title={title || text}
          aria-pressed={value === v}
          disabled={readOnly}
          onClick={() => value !== v && onChange(v)}
        >
          {text}
        </button>
      ))}
    </span>
  );
}
const METRIC_OPTIONS = Object.entries(VALUATION_METRICS);
// Lower-case a metric name for running text, keeping acronyms (EBITDA, EPS).
const metricWord = (label) =>
  /^[A-Z]+$/.test(label) ? label : label.toLowerCase();
const signedPct = (n) => `${n > 0.05 ? "+" : ""}${format(n, "pct")}`;
const baseLabel = (pick) =>
  pick.metric === "pe" ? "Price" : pick.base === "ev" ? "EV" : "Market cap";
const fwdYears = [2026, 2027, 2028];
// Step-by-step lines from a metric to a price (and value today).
function valuationSteps(r, pick, calc, cap, extra = {}) {
  const metric = VALUATION_METRICS[pick.metric],
    unit = pick.metric === "pe" ? "eps" : "money";
  const lines = [
    {
      label: `${metric.label} · ${yearLabel(pick.year)}`,
      value: format(calc.amount, unit),
    },
    { op: "×", label: "Multiple", value: `${pick.multiple}×` },
  ];
  if (calc.reason) return { lines, reason: calc.reason };
  if (pick.metric === "pe")
    lines.push({
      op: "=",
      label: "Price per share",
      value: format(calc.price, "price"),
      total: true,
    });
  else {
    lines.push({
      op: "=",
      label: pick.base === "ev" ? "Enterprise value" : "Market cap",
      value: format(pick.base === "ev" ? calc.ev : calc.equity),
      total: true,
    });
    if (pick.base === "ev")
      lines.push(
        { op: "−", label: "Debt", value: format(cap.debt) },
        { op: "−", label: "Minority interest", value: format(cap.nci) },
        ...(cap.preferred
          ? [{ op: "−", label: "Preferred", value: format(cap.preferred) }]
          : []),
        { op: "+", label: "Cash", value: format(cap.cash) },
        {
          op: "=",
          label: "Equity value",
          value: format(calc.equity),
          total: true,
        },
      );
    lines.push(
      { op: "÷", label: "Shares", value: format(calc.shares, "shares") },
      {
        op: "=",
        label: extra.future ? "Price at target date" : "Price per share",
        value: format(calc.price, "price"),
        total: true,
      },
    );
  }
  if (extra.future)
    lines.push(
      {
        op: "÷",
        label: `(1 + ${format(extra.rate, "pct")})^${extra.years.toFixed(2)} years`,
        value: format(
          Math.pow(1 + extra.rate / 100, extra.years),
          "multiple",
          3,
        ).replace("$", ""),
      },
      {
        op: "=",
        label: "Value today",
        value: format(extra.present, "price"),
        total: true,
      },
    );
  return { lines };
}
function StepTable({ lines }) {
  return (
    <table className="steps-table">
      <tbody>
        {lines.map((l, i) => (
          <tr key={i} className={l.total ? "total" : undefined}>
            <td className="op">{l.op}</td>
            <td>{l.label}</td>
            <td className="amount">{l.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
function PickControls({ pick, years, prefix, update, results, v }) {
  const r = results[pick.year],
    implied = impliedMultiple(r, pick, v);
  return (
    <div className="pick-controls">
      <label>
        Year
        <ModelSelect
          value={pick.year}
          onChange={(e) => update(`${prefix}year`, Number(e.target.value))}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {yearLabel(y)}
            </option>
          ))}
        </ModelSelect>
      </label>
      <label>
        Metric
        <ModelSelect
          value={pick.metric}
          onChange={(e) => {
            update(`${prefix}metric`, e.target.value);
            update(`${prefix}base`, VALUATION_METRICS[e.target.value].base);
          }}
        >
          {METRIC_OPTIONS.map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </ModelSelect>
      </label>
      {pick.metric !== "pe" && (
        <div className="pick-base">
          <span>Value as</span>
          <Seg
            label="Apply the multiple to"
            value={pick.base}
            onChange={(b) => update(`${prefix}base`, b)}
            options={[
              ["ev", "EV", "Enterprise value: market cap + debt − cash"],
              ["market", "Market cap", "Market cap: share price × shares"],
            ]}
          />
        </div>
      )}
      <label>
        Multiple
        <NumberInput
          label={`${baseLabel(pick)} / ${VALUATION_METRICS[pick.metric].label} multiple`}
          value={pick.multiple}
          min={0.000001}
          unit="multiple"
          onChange={(n) => update(`${prefix}multiple`, n)}
        />
        <small className="yoy-note">
          {implied === null
            ? "Enter today’s price to see the current multiple"
            : `Today: ${format(implied, "multiple", 1).replace("$", "")}× ${yearLabel(pick.year)}`}
        </small>
      </label>
    </div>
  );
}
function Valuation({ c, update, results }) {
  const v = c.valuation,
    cap = v.current,
    m = marketToday(v);
  const fwdPick = {
    year: v.year,
    metric: v.metric,
    base: v.base,
    multiple: v.multiple,
  };
  const fwd = valuePick(results[v.year], fwdPick, cap, v.shareBasis);
  const disc = valueCase(c, { ...v, mode: "future" });
  const vsToday = (p) =>
    v.quote > 0 && p !== null && p !== undefined
      ? `${signedPct((p / v.quote - 1) * 100)} vs today’s $${v.quote.toFixed(2)}`
      : "";
  const fwdSteps = valuationSteps(results[v.year], fwdPick, fwd, cap);
  const discSteps = valuationSteps(
    results[v.future.year],
    v.future,
    disc,
    v.target,
    {
      future: true,
      rate: v.discount,
      years: disc.years,
      present: disc.present,
    },
  );
  const shareLabel =
    v.shareBasis === "basic" ? "Basic shares" : "Fully diluted shares";
  const sotp = valueSotp(results[v.sotp.year], v.sotp, cap, v.shareBasis);
  const sotpLines = [
    ...sotp.parts.map((p, i) => ({
      op: i ? "+" : "",
      label: `${segNames[p.s]} ${SOTP_METRICS[v.sotp[p.s].metric].label.toLowerCase()} ${format(p.amount)} × ${v.sotp[p.s].multiple}`,
      value: format(p.value),
    })),
    {
      op: "−",
      label: `Unallocated G&A ${format(sotp.corporate)} × ${v.sotp.corporateMultiple}`,
      value: format(sotp.corporateValue),
    },
    { op: "=", label: "Enterprise value", value: format(sotp.ev), total: true },
    { op: "−", label: "Debt", value: format(cap.debt) },
    { op: "−", label: "Minority interest", value: format(cap.nci) },
    { op: "+", label: "Cash", value: format(cap.cash) },
    { op: "=", label: "Equity value", value: format(sotp.equity), total: true },
    { op: "÷", label: "Shares", value: format(sotp.shares, "shares") },
    {
      op: "=",
      label: "Price per share",
      value: format(sotp.price, "price"),
      total: true,
    },
  ];
  return (
    <section id="valuation" className="model-section">
      <SectionTitle
        title="6. Valuation"
        subtitle="Estimate a share price with a forward multiple, a future target discounted to today, or a sum of the parts."
      />
      <div className="valuation-panel market-today">
        <div className="panel-heading">
          <h3>
            Today’s Valuation
            <HelpTip
              label="Today’s Valuation"
              help={{
                what: "What the market says Neuronetics is worth today. EV values the whole business: market cap + debt + minority interest − cash.",
                calc:
                  cap.cash === seed.valuation.current.cash &&
                  cap.debt === seed.valuation.current.debt
                    ? [
                        ["", "Cash at Sep 30, 2026", "$22.1m"],
                        ["+", "Net offering proceeds", "$27.7m"],
                        ["−", "Perceptive prepayment + fees", "$16.1m"],
                        ["=", "Pro forma cash", "$33.7m"],
                        ["", "Debt $65.0m − $15.0m prepaid", "$50.0m"],
                      ]
                    : undefined,
                points: [
                  "Shares: 77.73m + 18.75m offered = 96.48m basic; 103.48m fully diluted.",
                  "Assumes the offering closed, the $15m prepayment was made by Nov 30, and the underwriters’ option wasn’t used.",
                  "Leaves out accrued interest, lender costs and Q4 cash flow.",
                ],
                source:
                  "Sources: Q3 2026 10-Q · 424B5 (Nov 12, 2026) · Perceptive Amendment No. 6.",
              }}
            />
          </h3>
          <Seg
            label="Share count"
            value={v.shareBasis}
            onChange={(b) => update("valuation.shareBasis", b)}
            options={[
              ["basic", "Basic", "Shares outstanding"],
              [
                "fullyDiluted",
                "Fully diluted",
                "Shares outstanding plus options, RSUs and warrants",
              ],
            ]}
          />
        </div>
        <table className="steps-table market-table">
          <tbody>
            <tr>
              <td className="op"></td>
              <td>
                Share price
                <span className="field-date">
                  close on{" "}
                  <ModelInput
                    type="date"
                    aria-label="Share price date"
                    value={v.quoteDate}
                    onChange={(e) =>
                      update("valuation.quoteDate", e.target.value)
                    }
                  />
                </span>
              </td>
              <td className="amount">
                <NumberInput
                  label="Share price"
                  optional
                  unit="price"
                  min={0.000001}
                  value={v.quote}
                  onChange={(n) => update("valuation.quote", n)}
                />
              </td>
            </tr>
            <tr>
              <td className="op">×</td>
              <td>{shareLabel}</td>
              <td className="amount">
                <NumberInput
                  label={shareLabel}
                  unit="shares"
                  min={v.shareBasis === "fullyDiluted" ? cap.basic : 0.000001}
                  value={cap[v.shareBasis]}
                  onChange={(n) =>
                    update(`valuation.current.${v.shareBasis}`, n)
                  }
                />
              </td>
            </tr>
            <tr className="total">
              <td className="op">=</td>
              <td>Market cap</td>
              <td className="amount">{format(m.marketCap)}</td>
            </tr>
            {[
              ["+", "debt", "Debt (principal)"],
              ["+", "nci", "Minority interest"],
              ["−", "cash", "Cash"],
            ].map(([op, k, l]) => (
              <tr key={k}>
                <td className="op">{op}</td>
                <td>{l}</td>
                <td className="amount">
                  <NumberInput
                    label={l}
                    min={0}
                    value={cap[k]}
                    onChange={(n) => update(`valuation.current.${k}`, n)}
                  />
                </td>
              </tr>
            ))}
            <tr className="total">
              <td className="op">=</td>
              <td>Enterprise value</td>
              <td className="amount">{format(m.ev)}</td>
            </tr>
          </tbody>
        </table>
        <p className="table-note">
          Cash, debt and shares are a pro forma estimate after the November 2026
          offering (underwriters’ option not exercised). Hover the ⓘ for the
          build-up. Enter the latest closing price above.
        </p>
      </div>
      <div className="valuation-panel valuation-method">
        <div className="panel-heading">
          <Seg
            label="Valuation method"
            value={v.mode}
            onChange={(mode) => update("valuation.mode", mode)}
            options={[
              [
                "today",
                "Forward multiple",
                "Apply a multiple to a forecast year; no discounting",
              ],
              [
                "future",
                "Discounted target",
                "Value at a future year end, discounted back to today",
              ],
              [
                "sotp",
                "Sum of the parts",
                "Value NeuroStar and Greenbrook separately",
              ],
            ]}
          />
          <span className="table-note method-note">
            The selected method feeds the summary bar.
            <HelpTip
              label={
                v.mode === "today"
                  ? "Forward multiple"
                  : v.mode === "future"
                    ? "Discounted target"
                    : "Sum of the parts"
              }
              help={
                v.mode === "today"
                  ? {
                      what: "Multiple × a forecast year’s metric = a share price today. No discounting.",
                      points: [
                        "Revenue and operating profit → EV (then − debt + cash).",
                        "Net income and EPS → market cap (P/E).",
                      ],
                    }
                  : v.mode === "future"
                    ? {
                        what: "A future year-end price, discounted back to today.",
                        calc: [
                          ["", "Future price", ""],
                          ["÷", "(1 + required return)^years", ""],
                          ["=", "Value today", ""],
                        ],
                        points: [
                          "Higher risk → higher return → lower value today.",
                          "15–25% is common for small, loss-making companies.",
                        ],
                      }
                    : {
                        what: "Value each business on its own multiple, then subtract corporate costs.",
                        points: [
                          "Unallocated G&A is subtracted at a multiple; leaving it out overstates value.",
                          "Then − debt − minority interest + cash, ÷ shares.",
                        ],
                      }
              }
            />
          </span>
        </div>
        {v.mode === "today" && (
          <>
            <PickControls
              pick={fwdPick}
              years={fwdYears}
              prefix="valuation."
              update={update}
              results={results}
              v={v}
            />
            {fwd.mismatch && <p className="pick-warning">{fwd.mismatch}</p>}
            <StepTable lines={fwdSteps.lines} />
            {fwdSteps.reason ? (
              <p className="pick-warning">{fwdSteps.reason}</p>
            ) : (
              <div className="valuation-result">
                <span>Implied price</span>
                <strong>{format(fwd.price, "price")}</strong>
                <small>{vsToday(fwd.price)}</small>
              </div>
            )}
          </>
        )}
        {v.mode === "future" && (
          <>
            <PickControls
              pick={v.future}
              years={[2027, 2028]}
              prefix="valuation.future."
              update={update}
              results={results}
              v={v}
            />
            <div className="pick-controls">
              <label>
                Required return
                <NumberInput
                  label="Required annual return"
                  unit="pct"
                  min={0}
                  max={100}
                  value={v.discount}
                  onChange={(n) => update("valuation.discount", n)}
                />
              </label>
              <label>
                Valuation date
                <ModelInput
                  type="date"
                  aria-label="Valuation date"
                  value={v.asOf}
                  onChange={(e) => update("valuation.asOf", e.target.value)}
                />
              </label>
              <label>
                Cash at target
                <NumberInput
                  label="Cash at target date"
                  min={0}
                  value={v.target.cash}
                  onChange={(n) => update("valuation.target.cash", n)}
                />
              </label>
              <label>
                Debt at target
                <NumberInput
                  label="Debt at target date"
                  min={0}
                  value={v.target.debt}
                  onChange={(n) => update("valuation.target.debt", n)}
                />
              </label>
            </div>
            {disc.mismatch && <p className="pick-warning">{disc.mismatch}</p>}
            <StepTable lines={discSteps.lines} />
            {disc.reason ? (
              <p className="pick-warning">{disc.reason}</p>
            ) : (
              <div className="valuation-result">
                <span>Value today</span>
                <strong>{format(disc.present, "price")}</strong>
                <small>{vsToday(disc.present)}</small>
              </div>
            )}
            <p className="table-note">
              Target-date cash and debt start at today’s figures; there is no
              cash-flow forecast yet.
            </p>
          </>
        )}
        {v.mode === "sotp" && (
          <>
            <div className="pick-controls sotp-controls">
              <label>
                Year
                <ModelSelect
                  value={v.sotp.year}
                  onChange={(e) =>
                    update("valuation.sotp.year", Number(e.target.value))
                  }
                >
                  {fwdYears.map((y) => (
                    <option key={y} value={y}>
                      {yearLabel(y)}
                    </option>
                  ))}
                </ModelSelect>
              </label>
              <label>
                Unallocated G&A multiple
                <NumberInput
                  label="Unallocated G&A multiple"
                  unit="multiple"
                  min={0}
                  value={v.sotp.corporateMultiple}
                  onChange={(n) =>
                    update("valuation.sotp.corporateMultiple", n)
                  }
                />
              </label>
              {["ns", "gb"].map((s) => (
                <React.Fragment key={s}>
                  <label>
                    {segNames[s]} metric
                    <ModelSelect
                      value={v.sotp[s].metric}
                      onChange={(e) =>
                        update(`valuation.sotp.${s}.metric`, e.target.value)
                      }
                    >
                      {Object.entries(SOTP_METRICS).map(([k, mm]) => (
                        <option key={k} value={k}>
                          {mm.label}
                        </option>
                      ))}
                    </ModelSelect>
                  </label>
                  <label>
                    {segNames[s]} multiple (EV /{" "}
                    {SOTP_METRICS[v.sotp[s].metric].label.toLowerCase()})
                    <NumberInput
                      label={`${segNames[s]} multiple`}
                      unit="multiple"
                      min={0}
                      value={v.sotp[s].multiple}
                      onChange={(n) =>
                        update(`valuation.sotp.${s}.multiple`, n)
                      }
                    />
                  </label>
                </React.Fragment>
              ))}
            </div>
            <StepTable lines={sotpLines} />
            {sotp.reason ? (
              <p className="pick-warning">{sotp.reason}</p>
            ) : (
              <div className="valuation-result">
                <span>Implied price</span>
                <strong>{format(sotp.price, "price")}</strong>
                <small>{vsToday(sotp.price)}</small>
              </div>
            )}
            <p className="table-note">
              Peer reference: BrainsWay for NeuroStar, LifeStance for Greenbrook
              (section 7).
            </p>
          </>
        )}
      </div>
      <div className="results-heading">
        <h3>Implied price by framework</h3>
        <span>
          Forward multiples · not discounted · {shareLabel.toLowerCase()}
        </span>
      </div>
      <TableScroll>
        <table className="model-table valuation-grid">
          <thead>
            <tr>
              <th scope="col">Framework</th>
              <th scope="col">Multiple</th>
              {fwdYears.map((y) => (
                <th scope="col" key={y}>
                  {yearLabel(y)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {METRIC_OPTIONS.map(([k, metric]) => {
              const pick = {
                metric: k,
                base: metric.base,
                multiple: v.grid[k],
              };
              return (
                <tr key={k}>
                  <th scope="row">
                    {k === "pe"
                      ? "P/E on EPS"
                      : `${metric.base === "ev" ? "EV" : "Market cap"} / ${metricWord(metric.label)}`}
                  </th>
                  <td>
                    <NumberInput
                      label={`${metric.label} grid multiple`}
                      unit="multiple"
                      min={0.000001}
                      value={v.grid[k]}
                      onChange={(n) => update(`valuation.grid.${k}`, n)}
                    />
                  </td>
                  {fwdYears.map((y) => {
                    const out = valuePick(
                      results[y],
                      { ...pick, year: y },
                      cap,
                      v.shareBasis,
                    );
                    return (
                      <td key={y}>
                        {format(out.price, "price")}
                        {out.price !== null && v.quote > 0 && (
                          <small className="yoy-note">
                            {signedPct((out.price / v.quote - 1) * 100)} vs
                            today
                          </small>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}
// Peers: analyst consensus and today's market multiples for BrainsWay and
// LifeStance next to Neuronetics. Seeded from src/peers.json; edits are kept
// in this browser and travel with backups.
const PEERS_KEY = "neuronetics-peers-v1";
function readPeers() {
  try {
    const saved = JSON.parse(localStorage.getItem(PEERS_KEY) || "null");
    if (saved && saved.version === 1 && Array.isArray(saved.companies)) {
      // Fill operating income added after the first seed, keeping edits.
      const fill = (years, seedYears) => {
        for (const y of Object.keys(seedYears || {}))
          if (years?.[y]) {
            if (!Object.hasOwn(years[y], "opIncome"))
              years[y].opIncome = seedYears[y].opIncome ?? null;
            if (!Object.hasOwn(years[y], "da")) {
              years[y].da = seedYears[y].da ?? null;
              years[y].ebitda = seedYears[y].ebitda ?? null;
            }
          }
      };
      for (const co of saved.companies)
        fill(co.years, peerSeed.companies.find((x) => x.id === co.id)?.years);
      fill(saved.neuronetics?.years, peerSeed.neuronetics.years);
      return saved;
    }
  } catch {
    /* fall back to seeded figures */
  }
  return JSON.parse(JSON.stringify(peerSeed));
}
function writePeers(data) {
  try {
    localStorage.setItem(PEERS_KEY, JSON.stringify(data));
  } catch {
    /* optional */
  }
  window.dispatchEvent(new Event("peers-updated"));
}
const PEER_YEARS = [2025, 2026, 2027, 2028];
const peerYearLabel = (y) => (y === 2025 ? "FY2025A" : `FY${y}E`);
function peerMarket(p) {
  const marketCap = p.price > 0 && p.shares > 0 ? p.price * p.shares : null;
  return {
    marketCap,
    netDebt: p.debt - p.cash,
    ev: marketCap === null ? null : marketCap + p.debt - p.cash,
  };
}
const ratio = (a, b) => (a > 0 && b > 0 ? a / b : null);
function Peers({ c, results }) {
  const readOnly = useContext(ReadOnlyContext);
  const [data, setData] = useState(readPeers);
  const [editing, setEditing] = useState(false);
  const [mktYear, setMktYear] = useState(2027);
  useEffect(() => {
    const reload = () => setData(readPeers());
    window.addEventListener("peers-updated", reload);
    return () => window.removeEventListener("peers-updated", reload);
  }, []);
  const set = (path, value) => {
    const next = JSON.parse(JSON.stringify(data));
    const parts = path.split(".");
    let ref = next;
    for (const k of parts.slice(0, -1)) ref = ref[k];
    ref[parts.at(-1)] = value;
    setData(next);
    writePeers(next);
  };
  const v = c.valuation,
    stim = marketToday(v),
    stimCap = {
      shares: v.current[v.shareBasis],
      cash: v.current.cash,
      debt: v.current.debt,
      nci: v.current.nci,
      priceDate: v.quoteDate,
      capitalDate: v.current.date,
    };
  const caseYears = Object.fromEntries(
    PEER_YEARS.map((y) => [
      y,
      {
        revenue: results[y].revenue,
        opIncome: results[y].op,
        ebitda: results[y].ebitda,
        eps: results[y].eps,
      },
    ]),
  );
  const groups = [
    ...data.companies.map((p, i) => ({
      key: p.id,
      title: `${p.name} (${p.ticker})`,
      sub: p.analog,
      years: p.years,
      path: `companies.${i}.years`,
      market: peerMarket(p),
      price: p.price,
      cap: {
        shares: p.shares,
        cash: p.cash,
        debt: p.debt,
        nci: 0,
        priceDate: p.priceDate,
        capitalDate: p.capitalDate,
      },
      estimateSource: "Yahoo Finance consensus, read Nov 18, 2026",
      kind: "analyst",
      editable: true,
    })),
    {
      key: "stim",
      title: "Neuronetics (STIM)",
      sub: "Analyst consensus; price and capital from Today’s Valuation",
      years: data.neuronetics.years,
      path: "neuronetics.years",
      market: {
        marketCap: stim.marketCap,
        netDebt: stim.netClaims,
        ev: stim.ev,
      },
      price: v.quote,
      cap: stimCap,
      estimateSource: "Yahoo Finance consensus, read Nov 18, 2026",
      kind: "analyst",
      editable: true,
    },
    {
      key: "case",
      title: "Neuronetics total",
      sub: `${c.name} forecast`,
      years: caseYears,
      market: {
        marketCap: stim.marketCap,
        netDebt: stim.netClaims,
        ev: stim.ev,
      },
      price: v.quote,
      cap: stimCap,
      estimateSource: `this scenario (${c.name})`,
      kind: "model",
      editable: false,
    },
  ];
  // Each peer is paired with the Neuronetics business it maps to:
  // BrainsWay → NeuroStar, LifeStance → Greenbrook. Segment rows are the
  // user's model; their "EV" is the Sum of the parts value from section 6.
  const sotpCalc = valueSotp(
    results[v.sotp.year],
    v.sotp,
    v.current,
    v.shareBasis,
  );
  // Segment profit is before company-wide costs; peers' operating income is
  // after theirs. Allocate unallocated G&A by revenue share to compare.
  const allocatedOp = (y, s) => {
    const r = results[y],
      share = r.revenue > 0 ? r[s].revenue / r.revenue : 0,
      corporate = r.corporate + (r.adjustment || 0);
    return r[s].profit - corporate * share;
  };
  const segmentGroup = (s) => {
    const part = sotpCalc.parts.find((x) => x.s === s);
    return {
      key: `seg-${s}`,
      segment: s,
      title: segNames[s],
      sub: `${c.name} segment forecast`,
      years: Object.fromEntries(
        PEER_YEARS.map((y) => [
          y,
          {
            revenue: results[y][s].revenue,
            opIncome: allocatedOp(y, s),
            ebitda: null,
            eps: null,
          },
        ]),
      ),
      market: { marketCap: null, ev: part.value },
      part,
      price: null,
      kind: "model",
      editable: false,
    };
  };
  const byKey = Object.fromEntries(groups.map((g) => [g.key, g]));
  const peerCategories = [
    ["TMS devices", [byKey.bway, segmentGroup("ns")]],
    ["Clinics", [byKey.lfst, segmentGroup("gb")]],
    ["Consolidated", [byKey.stim, byKey.case]],
  ].map(([cat, list]) => [cat, list.filter(Boolean)]);
  const orderedGroups = [
    byKey.bway,
    segmentGroup("ns"),
    byKey.lfst,
    segmentGroup("gb"),
    byKey.stim,
    byKey.case,
  ].filter(Boolean);
  // Plain-language math behind each multiple in the market table.
  const multipleHelp = (g, kind, y) => {
    const yr = g.years[y] || {},
      label = peerYearLabel(y),
      cap = g.cap || {};
    if (g.segment && kind === "op") {
      const r = results[y],
        share = r.revenue > 0 ? r[g.segment].revenue / r.revenue : 0,
        corporate = r.corporate + (r.adjustment || 0);
      return {
        what: `Your Sum of the parts value ÷ ${g.title}’s ${label} operating income after its share of corporate costs.`,
        calc: [
          ["", "Value (EV)", format(g.part.value)],
          ["", `Segment profit · ${label}`, format(r[g.segment].profit)],
          [
            "−",
            `Corporate costs × ${(share * 100).toFixed(0)}% revenue share`,
            format(corporate * share),
          ],
          ["=", "Operating income (allocated)", format(yr.opIncome)],
          [
            "",
            "EV ÷ operating income",
            `${(g.part.value / yr.opIncome).toFixed(1)}×`,
          ],
        ],
        source:
          "Your model. Unallocated G&A is split by revenue share so segments compare with peers’ operating income.",
      };
    }
    if (g.segment) {
      return {
        what: `Your Sum of the parts value for ${g.title} ÷ its ${label} revenue.`,
        calc: [
          [
            "",
            `${SOTP_METRICS[v.sotp[g.segment].metric].label} · ${yearLabel(v.sotp.year)}`,
            format(g.part.amount),
          ],
          ["×", "Your multiple", `${v.sotp[g.segment].multiple}×`],
          ["=", "Value (EV)", format(g.part.value)],
          ["÷", `${label} revenue`, format(yr.revenue)],
          ["=", "EV / revenue", `${(g.part.value / yr.revenue).toFixed(1)}×`],
        ],
        source:
          "Your model: Sum of the parts (section 6) and this scenario’s segment revenue.",
      };
    }
    const day = (d) =>
      d && Number.isFinite(Date.parse(d))
        ? new Date(`${d}T12:00:00`).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "date not set";
    const evLines = [
      [
        "",
        `Share price (${day(cap.priceDate)} close)`,
        format(g.price, "price"),
      ],
      ["×", "Shares", format(cap.shares, "shares")],
      ["=", "Market cap", format(g.market.marketCap)],
      ["+", "Debt", format(cap.debt)],
      ...(cap.nci ? [["+", "Minority interest", format(cap.nci)]] : []),
      ["−", "Cash", format(cap.cash)],
      ["=", "Enterprise value", format(g.market.ev)],
    ];
    const figureSource =
      (kind === "op" || kind === "ebitda") &&
      g.kind === "analyst" &&
      g.key !== "stim"
        ? "an estimate from reported results (Q1–Q3 2026 + Q4 at the Q3 run rate; FY2027E at the FY2026E margin), not consensus"
        : g.estimateSource;
    const sources = `Sources: ${g.key === "stim" || g.key === "case" ? "price, cash, debt and shares from Today’s Valuation (section 6)" : `cash, debt and shares as of ${day(cap.capitalDate)}`}; ${label} figure from ${figureSource}.`;
    if (kind === "pe")
      return {
        what: `Share price ÷ ${label} EPS. How many years of earnings the market pays for.`,
        calc: [
          [
            "",
            `Share price (${day(cap.priceDate)} close)`,
            format(g.price, "price"),
          ],
          ["÷", `${label} EPS`, format(yr.eps, "eps")],
          ["=", "P/E", `${(g.price / yr.eps).toFixed(1)}×`],
        ],
        source: `Source: ${label} EPS from ${g.estimateSource}${g.key === "lfst" ? " (may be adjusted)" : ""}.`,
      };
    const metric =
        kind === "op"
          ? "operating income"
          : kind === "ebitda"
            ? "EBITDA"
            : "revenue",
      amount =
        kind === "op"
          ? yr.opIncome
          : kind === "ebitda"
            ? yr.ebitda
            : yr.revenue;
    return {
      what: `Enterprise value ÷ ${label} ${metric}.`,
      calc: [
        ...evLines,
        ["÷", `${label} ${metric}`, format(amount)],
        ["=", `EV / ${metric}`, `${(g.market.ev / amount).toFixed(1)}×`],
      ],
      ...(kind === "ebitda"
        ? {
            points: [
              `EBITDA = operating income ${format(yr.opIncome)} + D&A ${format(yr.da ?? yr.ebitda - yr.opIncome)}.`,
              "Plain EBITDA, same definition for every company.",
            ],
          }
        : {}),
      source: sources,
    };
  };
  const MultipleCell = ({ g, kind, year, value }) => (
    <td>
      {value === null ? (
        "—"
      ) : (
        <MathValue
          text={`${value.toFixed(1)}×`}
          label={`${g.title} · ${kind === "pe" ? "P/E" : kind === "op" ? "EV / operating income" : kind === "ebitda" ? "EV / EBITDA" : "EV / revenue"} ${peerYearLabel(year)}`}
          help={multipleHelp(g, kind, year)}
        />
      )}
    </td>
  );

  const consensusGroups = orderedGroups;
  const lines = [
    ["revenue", "Revenue", "money"],
    ["opIncome", "Operating income", "money"],
    ["ebitda", "EBITDA", "money"],
    ["eps", "EPS", "eps"],
  ];
  const cell = (g, y, k, unit) => {
    const val = g.years[y]?.[k];
    if (editing && g.editable && !readOnly)
      return (
        <NumberInput
          label={`${g.title} ${peerYearLabel(y)} ${k}`}
          unit={unit === "eps" ? "price" : "money"}
          optional
          value={val ?? null}
          onChange={(n) => set(`${g.path}.${y}.${k}`, n)}
        />
      );
    return val === null || val === undefined ? "—" : format(val, unit);
  };
  return (
    <section id="peers" className="model-section">
      <SectionTitle
        title="7. Peers"
        subtitle="Analyst consensus and today’s valuation for BrainsWay and LifeStance, next to Neuronetics."
      />
      <div className="peer-toolbar">
        <span className="table-note">
          Seeded {data.asOf === peerSeed.asOf ? "Nov 18, 2026" : "and edited"}{" "}
          from public sources; coverage is thin.
          <HelpTip
            label="Peer sources"
            help={{
              what: "Analyst consensus from Yahoo Finance (read Nov 18, 2026); cash, debt and shares from each company’s latest results.",
              points: [
                "Coverage is thin: 1–10 analysts per figure.",
                "FY2028 is mostly blank: free sources stop at FY2027.",
                "BrainsWay: 40.13m shares (1 ADS = 1 share since Mar 2026); $63.2m cash and deposits, no debt.",
                "LifeStance: 380.2m shares; $218.8m cash, $255.5m debt. FY2026 EBITDA is the guidance midpoint.",
                "LifeStance EPS may be adjusted (non-GAAP).",
              ],
              source: "Edit figures to update; Reset restores these.",
            }}
          />
        </span>
        {!readOnly && (
          <span className="peer-actions">
            <button type="button" onClick={() => setEditing((e) => !e)}>
              {editing ? "Done editing" : "Edit figures"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  const fresh = JSON.parse(JSON.stringify(peerSeed));
                  setData(fresh);
                  writePeers(fresh);
                }}
              >
                Reset to seeded figures
              </button>
            )}
          </span>
        )}
      </div>
      <div className="results-heading">
        <h3 className="peer-heading">
          How the market values them today
          <HelpTip
            label="How EBITDA is defined here"
            help={{
              what: "Every EBITDA in this section is plain EBITDA: GAAP operating income + D&A, worked out the same way for each company.",
              points: [
                "Company “adjusted EBITDA” figures are not used: each adds back different items.",
                "BrainsWay adds back stock comp ($1.8m in Q1–Q3 2026). It reports under IFRS, so some lease cost is depreciation, lifting EBITDA slightly vs US GAAP.",
                "LifeStance adds back stock comp ($53.1m in Q1–Q3 2026), contingent-consideration losses and cloud-software amortization.",
                "Neuronetics adds back stock comp, restructuring and debt-extinguishment losses.",
                "NeuroStar and Greenbrook show no EBITDA: D&A isn’t reported by segment.",
              ],
            }}
          />
        </h3>
        <span className="peer-year-switch">
          <Seg
            label="Forecast year for multiples"
            value={mktYear}
            onChange={setMktYear}
            options={[
              [2026, "FY2026E"],
              [2027, "FY2027E"],
            ]}
          />
        </span>
      </div>
      <TableScroll>
        <table className="model-table peers-multiples">
          <thead>
            <tr>
              <th scope="col">7. Peers · today</th>
              <th scope="col" className="source-column">
                Source
              </th>
              <th scope="col">Price</th>
              <th scope="col">Market cap</th>
              <th scope="col">EV</th>
              {["EV / revenue", "EV / op. income", "EV / EBITDA", "P/E"].map(
                (h) => (
                  <th scope="col" key={h}>
                    {h}
                    <small>{peerYearLabel(mktYear)}</small>
                  </th>
                ),
              )}
            </tr>
          </thead>
          {peerCategories.map(([cat, members]) => (
            <tbody key={cat}>
              <tr className="peer-category">
                <th scope="rowgroup" colSpan={9}>
                  {cat}
                </th>
              </tr>
              {members.map((g) => {
                const yr = g.years[mktYear] || {};
                const pe = (eps) =>
                  g.price > 0 && eps > 0 ? g.price / eps : null;
                return (
                  <tr key={g.key} className={`source-${g.kind}`}>
                    <th scope="row">{g.title}</th>
                    <td className="source-column">
                      {g.kind === "model" ? "Your model" : "Analyst consensus"}
                    </td>
                    <td>{g.price > 0 ? format(g.price, "price") : "—"}</td>
                    <td>
                      {g.market.marketCap === null
                        ? "—"
                        : format(g.market.marketCap)}
                    </td>
                    <td>{format(g.market.ev)}</td>
                    <MultipleCell
                      g={g}
                      kind="revenue"
                      year={mktYear}
                      value={ratio(g.market.ev, yr.revenue)}
                    />
                    <MultipleCell
                      g={g}
                      kind="op"
                      year={mktYear}
                      value={ratio(g.market.ev, yr.opIncome)}
                    />
                    <MultipleCell
                      g={g}
                      kind="ebitda"
                      year={mktYear}
                      value={ratio(g.market.ev, yr.ebitda)}
                    />
                    <MultipleCell
                      g={g}
                      kind="pe"
                      year={mktYear}
                      value={pe(yr.eps)}
                    />
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </TableScroll>
      {editing && !readOnly && (
        <TableScroll>
          <table className="model-table peers-capital">
            <thead>
              <tr>
                <th scope="col">Market inputs</th>
                <th scope="col">Price</th>
                <th scope="col">Price date</th>
                <th scope="col">Shares (m)</th>
                <th scope="col">Cash</th>
                <th scope="col">Debt</th>
              </tr>
            </thead>
            <tbody>
              {data.companies.map((p, i) => (
                <tr key={p.id}>
                  <th scope="row">{p.name}</th>
                  <td>
                    <NumberInput
                      label={`${p.name} price`}
                      unit="price"
                      min={0}
                      value={p.price}
                      onChange={(n) => set(`companies.${i}.price`, n)}
                    />
                  </td>
                  <td>
                    <ModelInput
                      type="date"
                      aria-label={`${p.name} price date`}
                      value={p.priceDate}
                      onChange={(e) =>
                        set(`companies.${i}.priceDate`, e.target.value)
                      }
                    />
                  </td>
                  <td>
                    <NumberInput
                      label={`${p.name} shares`}
                      unit="shares"
                      min={0}
                      value={p.shares}
                      onChange={(n) => set(`companies.${i}.shares`, n)}
                    />
                  </td>
                  <td>
                    <NumberInput
                      label={`${p.name} cash`}
                      min={0}
                      value={p.cash}
                      onChange={(n) => set(`companies.${i}.cash`, n)}
                    />
                  </td>
                  <td>
                    <NumberInput
                      label={`${p.name} debt`}
                      min={0}
                      value={p.debt}
                      onChange={(n) => set(`companies.${i}.debt`, n)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
      <div className="results-heading">
        <h3>Analyst consensus</h3>
        <span>$m except EPS · FY2025 actual</span>
      </div>
      <TableScroll>
        <table className="model-table peers-table">
          <thead>
            <tr>
              <th scope="col">7. Peers · $m</th>
              {PEER_YEARS.map((y) => (
                <th scope="col" key={y}>
                  {peerYearLabel(y)}
                </th>
              ))}
            </tr>
          </thead>
          {consensusGroups.map((g) => (
            <tbody key={g.key} className={`source-${g.kind}`}>
              <tr className={`peer-group source-${g.kind}`}>
                <th scope="rowgroup" colSpan={5}>
                  <strong>{g.title}</strong>
                  <small>
                    {g.kind === "model" ? "Your model" : "Analyst consensus"} ·{" "}
                    {g.sub}
                  </small>
                </th>
              </tr>
              {lines.map(([k, label, unit]) => (
                <tr key={k}>
                  <th scope="row">
                    {label}
                    {(k === "opIncome" || k === "ebitda") &&
                      g.kind === "analyst" &&
                      g.key !== "stim" && (
                        <small>Estimated from reported results</small>
                      )}
                  </th>
                  {PEER_YEARS.map((y) => (
                    <td key={y}>
                      {cell(g, y, k, unit)}
                      {!(editing && g.editable) && (
                        <YoyNote
                          change={yoyChange(
                            g.years[y]?.[k],
                            g.years[y - 1]?.[k],
                            k,
                          )}
                        />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </TableScroll>
    </section>
  );
}
function valuationFormula(c, v, year) {
  const calc = valueCase(c, v, year);
  if (calc.reason) return calc.reason;
  if (v.mode === "sotp")
    return `Sum of the parts: ${calc.parts
      .map((x) => `${segNames[x.s]} ${format(x.value)}`)
      .join(
        " + ",
      )} − ${format(calc.corporateValue)} capitalised unallocated G&A = ${format(calc.ev)} EV; − ${format(calc.netClaims)} net debt and other claims = ${format(calc.equity)} equity; ÷ ${format(calc.shares, "shares")} shares = ${format(calc.price, "price")}.`;
  const p = calc.pick,
    metric = VALUATION_METRICS[p.metric],
    mm = (n) => format(n, "money"),
    head = `${p.metric === "pe" ? format(calc.amount, "eps") : mm(calc.amount)} ${metricWord(metric.label)} × ${p.multiple}`;
  const body =
    p.metric === "pe"
      ? `${head} = ${format(calc.price, "price")} per share.`
      : p.base === "ev"
        ? `${head} = ${mm(calc.ev)} EV; − ${mm(calc.netClaims)} net debt and other claims = ${mm(calc.equity)} equity; ÷ ${format(calc.shares, "shares")} shares = ${format(calc.price, "price")}.`
        : `${head} = ${mm(calc.equity)} market cap; ÷ ${format(calc.shares, "shares")} shares = ${format(calc.price, "price")}.`;
  return v.mode === "future"
    ? `${body} ÷ (1 + ${format(v.discount, "pct")})^${calc.years.toFixed(2)} years = ${format(calc.present, "price")} today.`
    : body;
}
function Compare({ cases, c, onClose }) {
  const [aId, setA] = useState(cases.find((x) => x.id !== c.id)?.id || c.id),
    [bId, setB] = useState(c.id),
    [year, setYear] = useState(2028),
    [match, setMatch] = useState(true),
    [onlyChanges, setOnlyChanges] = useState(true),
    [openResult, setOpenResult] = useState(null);
  const a = cases.find((x) => x.id === aId) || cases[0],
    b = cases.find((x) => x.id === bId) || c,
    A = calculate(a),
    B = calculate(b),
    va = a.valuation,
    vb = match ? a.valuation : b.valuation,
    yearFor = (v) => (v.mode === "future" && year < 2027 ? 2027 : year),
    av = valueCase(a, va, yearFor(va)),
    bv = valueCase(b, vb, yearFor(vb)),
    diffs = differences(a, b),
    bridge = contributions(a, b, year);
  const rows = [
    ["ns.revenue", "NeuroStar sales", "money"],
    ["ns.profit", "NeuroStar profit", "money"],
    ["gb.revenue", "Greenbrook sales", "money"],
    ["gb.profit", "Greenbrook profit", "money"],
    ["op", "Income (loss) from operations", "money"],
    ["pretax", "Income (loss) before income taxes", "money"],
    ["net", "Net income (loss)", "money"],
    ["common", "Common shareholder profit", "money"],
    ["basicEPS", "Basic EPS", "eps"],
    ["eps", "Diluted EPS", "eps"],
  ];
  return (
    <section id="comparison" className="comparison">
      <SectionTitle
        number="COMPARE / TWO CASES"
        title="See what changed"
        subtitle="Keep valuation settings matched to isolate the operating assumptions."
      >
        <button onClick={onClose}>
          <X size={16} /> Close comparison
        </button>
      </SectionTitle>
      <div className="compare-selectors">
        <label>
          Case A
          <ModelSelect value={a.id} onChange={(e) => setA(e.target.value)}>
            {cases.map((x) => (
              <option value={x.id} key={x.id}>
                {x.name}
              </option>
            ))}
          </ModelSelect>
        </label>
        <ArrowsLeftRight size={22} />
        <label>
          Case B
          <ModelSelect value={b.id} onChange={(e) => setB(e.target.value)}>
            {cases.map((x) => (
              <option value={x.id} key={x.id}>
                {x.name}
              </option>
            ))}
          </ModelSelect>
        </label>
        <label>
          Explain changes in
          <ModelSelect
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            <option value={2027}>FY2027E</option>
            <option value={2028}>FY2028E</option>
          </ModelSelect>
        </label>
      </div>
      {cases.length === 1 && (
        <p className="note-box">
          Open <strong>Case</strong> and choose <strong>Duplicate</strong>,
          change a few assumptions, then return here to compare them.
        </p>
      )}
      <label className="check-label">
        <ModelInput
          type="checkbox"
          checked={match}
          onChange={(e) => setMatch(e.target.checked)}
        />{" "}
        Use Case A’s valuation settings for both cases
      </label>
      <p className="table-note">
        {match
          ? `Both use ${va.multiple}× ${va.metric === "pe" ? "P/E" : va.metric === "ev" ? "operating profit" : "common earnings"}, ${va.mode === "today" ? "without discounting" : "discounted to " + va.asOf}, and the same capital structure.`
          : "Each case uses its own valuation method, multiple, capital structure and discount settings."}
      </p>
      <TableScroll>
        <table className="model-table compare-table">
          <thead>
            <tr>
              <th>Result</th>
              <th className="history">
                FY2025<small>Reference</small>
              </th>
              {[2027, 2028].map((y) => (
                <React.Fragment key={y}>
                  <th>
                    {a.name}
                    <small>{yearLabel(y)}</small>
                  </th>
                  <th>
                    {b.name}
                    <small>{yearLabel(y)}</small>
                  </th>
                  <th>
                    Change<small>B − A</small>
                  </th>
                </React.Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, l, u]) => (
              <React.Fragment key={k}>
                <tr className="metric-row">
                  <th>
                    <button
                      className="metric-name"
                      aria-expanded={openResult === k}
                      onClick={() => setOpenResult(openResult === k ? null : k)}
                    >
                      <strong>{l}</strong>
                      <span className="calc-affordance">
                        <CaretDown />
                        <span>{openResult === k ? "Hide" : "Explain"}</span>
                      </span>
                    </button>
                  </th>
                  <td className="history">{format(getAt(A[2025], k), u)}</td>
                  {[2027, 2028].map((y) => (
                    <React.Fragment key={y}>
                      <td>{format(getAt(A[y], k), u)}</td>
                      <td>{format(getAt(B[y], k), u)}</td>
                      <td className="delta">
                        {format(getAt(B[y], k) - getAt(A[y], k), u)}
                      </td>
                    </React.Fragment>
                  ))}
                </tr>
                {openResult === k && (
                  <tr className="calculation-row">
                    <td colSpan={8}>
                      <h3>
                        {l} · {yearLabel(year)}
                      </h3>
                      {[
                        [a, A],
                        [b, B],
                      ].map(([item, calc]) => {
                        const parts = k.split(".");
                        return (
                          <p key={item === a ? "a" : "b"}>
                            <strong>{item.name}: </strong>
                            {formula(
                              item,
                              calc,
                              parts.length === 2 ? parts[0] : "",
                              parts.at(-1),
                              year,
                            )}
                          </p>
                        );
                      })}
                      <p>
                        Change: {format(getAt(B[year], k), u)} − (
                        {format(getAt(A[year], k), u)}) ={" "}
                        {format(getAt(B[year], k) - getAt(A[year], k), u)}.
                      </p>
                      <p>
                        FY2025 reference:{" "}
                        {formula(
                          a,
                          A,
                          k.includes(".") ? k.split(".")[0] : "",
                          k.split(".").at(-1),
                          2025,
                        )}
                      </p>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            <tr className="total-row metric-row">
              <th>
                <button
                  className="metric-name"
                  aria-expanded={openResult === "price"}
                  onClick={() =>
                    setOpenResult(openResult === "price" ? null : "price")
                  }
                >
                  Implied share price
                  <span className="calc-affordance">
                    <CaretDown />
                    <span>Explain</span>
                  </span>
                </button>
              </th>
              <td className="history">N/M</td>
              {[2027, 2028].map((y) => {
                const x = valueCase(a, va, y).present,
                  z = valueCase(b, vb, y).present;
                return (
                  <React.Fragment key={y}>
                    <td>{format(x, "price")}</td>
                    <td>{format(z, "price")}</td>
                    <td>
                      {format(x === null || z === null ? null : z - x, "price")}
                    </td>
                  </React.Fragment>
                );
              })}
            </tr>
            {openResult === "price" && (
              <tr className="calculation-row">
                <td colSpan={8}>
                  <h3>Implied share price · {yearLabel(year)}</h3>
                  {[
                    [a, va, av],
                    [b, vb, bv],
                  ].map(([item, settings], i) => (
                    <p key={i}>
                      <strong>{item.name}: </strong>
                      {valuationFormula(item, settings, yearFor(settings))}
                    </p>
                  ))}
                  <p>FY2025: N/M because earnings were negative.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </TableScroll>
      <details open>
        <summary>
          What moved shareholder profit in {year}? <CaretDown />
        </summary>
        <p className="table-note">
          An exact bridge using B − A. Sales add to profit; cost increases
          reduce it. These are changes in calculated dollars, so growth
          interactions are included once.
        </p>
        <div className="profit-bridge">
          <div>
            <span>Start · {a.name}</span>
            <strong>{format(A[year].common)}</strong>
          </div>
          {bridge
            .filter((x) => Math.abs(x.delta) > 1e-9)
            .map((x) => (
              <div key={x.label}>
                <span>{x.label}</span>
                <strong>
                  {x.delta > 0 ? "+" : ""}
                  {format(x.delta)}
                </strong>
              </div>
            ))}
          <div className="bridge-end">
            <span>Finish · {b.name}</span>
            <strong>{format(B[year].common)}</strong>
          </div>
        </div>
        <p className="table-note">
          EPS earnings effect:{" "}
          {format(
            (B[year].common - A[year].common) / A[year].effectiveDiluted,
            "eps",
            6,
          )}
          . Share-count effect:{" "}
          {format(
            B[year].eps - B[year].common / A[year].effectiveDiluted,
            "eps",
            6,
          )}
          . Together: {format(B[year].eps - A[year].eps, "eps")}.
        </p>
        <p className="table-note">
          Share value: {format(av.present, "price")} →{" "}
          {format(bv.present, "price")}.{" "}
          {match
            ? "With matched valuation settings, this reflects earnings changes and the EPS share effect (for P/E)."
            : "Both operating and valuation assumptions can contribute; match settings to isolate operations."}
        </p>
      </details>
      <details>
        <summary>
          Assumptions behind the change <CaretDown />
        </summary>
        <label className="check-label">
          <ModelInput
            type="checkbox"
            checked={onlyChanges}
            onChange={(e) => setOnlyChanges(e.target.checked)}
          />{" "}
          Changed assumptions only
        </label>
        {diffs.length === 0 && <p>No operating assumptions differ.</p>}
        <TableScroll>
          <table className="model-table">
            <thead>
              <tr>
                <th>Assumption</th>
                <th>{a.name}</th>
                <th>{b.name}</th>
              </tr>
            </thead>
            <tbody>
              {(onlyChanges ? diffs : allAssumptions(a, b)).map((d) => (
                <tr key={d.path}>
                  <th>{fieldLabel(d.path)}</th>
                  <td>
                    {typeof d.a === "number"
                      ? d.a.toLocaleString("en-US", {
                          maximumFractionDigits: 6,
                        })
                      : d.a}
                  </td>
                  <td>
                    {typeof d.b === "number"
                      ? d.b.toLocaleString("en-US", {
                          maximumFractionDigits: 6,
                        })
                      : d.b}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </details>
    </section>
  );
}
function allAssumptions(a, b) {
  const out = [];
  function walk(x, y, path) {
    for (const k of Object.keys(x)) {
      if (["id", "name", "valuation", "setup", "notes"].includes(k) && !path)
        continue;
      const p = path ? `${path}.${k}` : k;
      if (x[k] && typeof x[k] === "object") walk(x[k], y[k], p);
      else out.push({ path: p, a: x[k], b: y[k] });
    }
  }
  walk(a, b, "");
  return out;
}
export function App({
  initialCases,
  onCasesChange,
  cloudStatus,
  accountBar,
  onOpenCommunity,
  readOnly = false,
  initialActive,
  onActiveCaseChange,
  publishControl,
}) {
  const [loaded] = useState(() =>
      initialCases ? { cases: initialCases, warning: "" } : initial(),
    ),
    [cases, setCases] = useState(loaded.cases),
    [active, setActive] = useState(() =>
      loaded.cases.some((x) => x.id === initialActive)
        ? initialActive
        : loaded.cases[0].id,
    ),
    [warning, setWarning] = useState(loaded.warning),
    [saveStatus, setSaveStatus] = useState("Saved on this browser"),
    [expanded, setExpanded] = useState({}),
    [compare, setCompare] = useState(false),
    [nav, setNav] = useState("baseline"),
    [summaryYear, setSummaryYear] = useState(2028),
    [name, setName] = useState(""),
    [notice, setNotice] = useState(""),
    [removed, setRemoved] = useState(null),
    [confirmDelete, setConfirmDelete] = useState(false);
  const upload = useRef(null),
    nameInput = useRef(null);
  useStickyTableHeaders();
  const c = cases.find((x) => x.id === active) || cases[0],
    results = calculate(c),
    headlineYear =
      c.valuation.mode === "future"
        ? summaryYear < 2027
          ? null
          : summaryYear
        : summaryYear < 2026
          ? null
          : summaryYear,
    valuation = headlineYear ? valueCase(c, c.valuation, headlineYear) : null;
  useEffect(() => {
    if (warning || readOnly) return;
    if (onCasesChange) {
      onCasesChange(cases);
      return;
    }
    try {
      cases.forEach(validateCase);
      localStorage.setItem(STORAGE, JSON.stringify({ version: 1, cases }));
      setSaveStatus("Saved on this browser");
    } catch {
      setSaveStatus("Could not save · download a backup");
    }
  }, [cases, warning, readOnly, onCasesChange]);
  useEffect(() => {
    onActiveCaseChange?.(c.id);
  }, [c.id, onActiveCaseChange]);
  useEffect(() => setName(c.name), [c.id, c.name]);
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length)
          setNav(
            visible.some((e) => e.target.id === "setup")
              ? "baseline"
              : visible[0].target.id,
          );
      },
      { rootMargin: "-170px 0px -55% 0px" },
    );
    document.querySelectorAll("section[id]").forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, [compare]);
  function update(path, value) {
    if (readOnly) return;
    setCases((all) =>
      all.map((x) => {
        if (x.id !== c.id) return x;
        let next = updateCostInput(x, path, value);
        if (path === "base.tax") next = setAt(next, "base.taxMode", "dollars");
        if (path.endsWith(".basic")) {
          const prefix = path.slice(0, -6);
          if (prefix.includes("valuation")) {
            if (getAt(next, `${prefix}.fullyDiluted`) < value)
              next = setAt(next, `${prefix}.fullyDiluted`, value);
          } else if (getAt(next, `${prefix}.diluted`) < value)
            next = setAt(next, `${prefix}.diluted`, value);
        }
        return next;
      }),
    );
  }
  function duplicate() {
    if (cases.length >= 50) {
      setNotice(
        onCasesChange
          ? "You can save up to 50 cases. Remove one to make room."
          : "You can save up to 50 cases. Download a backup to keep an archive.",
      );
      return;
    }
    const copy = {
      ...clone(c),
      id: crypto.randomUUID(),
      name: `${c.name.slice(0, 85)} copy`,
    };
    openNewCase(
      copy,
      `This is a copy of “${c.name}”. Your original is unchanged. Give the copy its own name.`,
    );
  }
  // A new case opens at the top with its name ready to change, so it's clear
  // which case you're now editing.
  function openNewCase(next, intro) {
    setCases([...cases, next]);
    setActive(next.id);
    setExpanded({});
    setNotice(intro);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      nameInput.current?.focus({ preventScroll: true });
      nameInput.current?.select();
    }, 350);
  }
  function removeCase() {
    if (cases.length === 1) return;
    setRemoved(c);
    setCases((p) => p.filter((x) => x.id !== c.id));
    setActive(cases.find((x) => x.id !== c.id).id);
    setExpanded({});
    setNotice(`“${c.name}” deleted.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function commitName() {
    const next = name.trim();
    if (next && next !== c.name) update("name", next);
    else setName(c.name);
  }
  function startFresh() {
    if (cases.length >= 50) {
      setNotice(
        onCasesChange
          ? "You can save up to 50 cases. Remove one to make room."
          : "You can save up to 50 cases. Download a backup to keep an archive.",
      );
      return;
    }
    const fresh = newCase(`Case ${cases.length + 1}`);
    openNewCase(
      fresh,
      "This is a new case with the starting assumptions. Your other cases are unchanged. Give it a name.",
    );
  }
  function exportCases() {
    try {
      cases.forEach(validateCase);
    } catch (e) {
      setNotice(`Check your inputs before exporting: ${e.message}`);
      return;
    }
    const blob = new Blob(
        [
          JSON.stringify(
            {
              version: 1,
              exportedAt: new Date().toISOString(),
              cases,
              peers: readPeers(),
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `neuronetics-scenarios-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(
      "Backup download started. It includes all your scenarios. Keep the file, then choose Restore backup to reopen it here or in another browser.",
    );
  }
  async function importCases(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw Error("Backup is larger than 2 MB.");
      const text = await file.text(),
        imported = parseBackup(text);
      const peers = JSON.parse(text).peers;
      if (peers?.version === 1 && Array.isArray(peers.companies))
        writePeers(peers);
      if (cases.length + imported.length > 50)
        throw Error("Import would exceed 50 saved cases.");
      setCases((p) => [
        ...p,
        ...imported.map((x) => ({
          ...x,
          id: crypto.randomUUID(),
          name: `${x.name.slice(0, 85)} (imported)`,
        })),
      ]);
      setNotice(`Imported ${imported.length} cases. Existing cases were kept.`);
    } catch (err) {
      setNotice(`Import stopped: ${err.message}`);
    } finally {
      e.target.value = "";
    }
  }
  const commonProps = { c, results, update, expanded, setExpanded };
  return (
    <ReadOnlyContext.Provider value={readOnly}>
      {accountBar}
      <a className="skip-link" href="#main">
        Skip to calculator
      </a>
      <header className="app-header">
        <div className="case-picker">
          {readOnly ? (
            <strong className="case-name-text">{c.name}</strong>
          ) : (
            <input
              ref={nameInput}
              className="case-name-input"
              aria-label="Case name"
              title="Click to rename this case"
              maxLength={100}
              size={Math.max(6, name.length)}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") {
                  setName(c.name);
                  requestAnimationFrame(() => e.target.blur());
                }
              }}
            />
          )}
          {cases.length > 1 && (
            <ModelSelect
              className="case-switch"
              aria-label="Switch case"
              title="Switch case"
              value={c.id}
              onChange={(e) => {
                setActive(e.target.value);
                setExpanded({});
              }}
            >
              {cases.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </ModelSelect>
          )}
        </div>
        <div className="case-toolbar">
          {!readOnly && (
            <>
              <CaseMenu
                onNew={startFresh}
                onDuplicate={duplicate}
                onShare={
                  publishControl
                    ? () =>
                        document
                          .getElementById("share")
                          ?.scrollIntoView({ behavior: "smooth" })
                    : null
                }
                onDelete={() => setConfirmDelete(true)}
                canDelete={cases.length > 1}
              />
              <button
                className="primary"
                onClick={() => {
                  setCompare(!compare);
                  if (!compare)
                    setTimeout(
                      () =>
                        document
                          .getElementById("comparison")
                          ?.scrollIntoView({ behavior: "smooth" }),
                      50,
                    );
                }}
              >
                <ArrowsLeftRight size={17} /> Compare
              </button>
            </>
          )}
        </div>
      </header>
      <div className="summary-bar">
        <div className="summary-year">
          <ModelSelect
            aria-label="Summary year"
            value={summaryYear}
            onChange={(e) => setSummaryYear(Number(e.target.value))}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {yearLabel(y)}
              </option>
            ))}
          </ModelSelect>
          {summaryYear === 2025 && <span>Historical reference</span>}
          <span className="units-note">$ in millions, except per share</span>
        </div>
        {[
          [
            "op",
            "Income (loss) from operations",
            "GAAP operating income",
            "money",
          ],
          [
            "common",
            "Shareholder profit",
            "Net income for common holders",
            "money",
          ],
          ["eps", "Earnings per share", "Diluted EPS", "eps"],
        ].map(([k, l, d, u]) => (
          <button
            className="summary-metric"
            key={k}
            onClick={() => {
              document
                .getElementById(k === "eps" ? "shares" : "combined")
                ?.scrollIntoView({ behavior: "smooth" });
              setExpanded((p) => ({ ...p, [`company-${k}`]: summaryYear }));
            }}
          >
            <span>{l}</span>
            <strong>{format(results[summaryYear][k], u)}</strong>
            <small>{d}</small>
          </button>
        ))}
        <a href="#valuation" className="summary-metric">
          <span>Implied share price</span>
          <strong>
            {valuation ? format(valuation.present, "price") : "N/M"}
          </strong>
          <small>
            {!valuation
              ? c.valuation.mode === "future"
                ? "Select 2027 or 2028 to value"
                : "Select 2026–2028 to value"
              : c.valuation.mode === "sotp"
                ? "Sum of the parts"
                : `${valuation.pick.multiple}× ${metricWord(VALUATION_METRICS[valuation.pick.metric].label)}${c.valuation.mode === "future" ? " · discounted" : ""}`}
          </small>
        </a>
      </div>
      {cloudStatus === "Not saved" && (
        <div className="status-banner" role="alert">
          Your latest changes aren’t saved to your account yet. Keep this tab
          open; they’ll save when the connection is back.
        </div>
      )}
      {!readOnly && !onCasesChange && (
        <div className="utility-bar">
          <div className="save-details">
            <strong className="save-state" role="status">
              <Check size={16} />
              {saveStatus}
            </strong>
            {!readOnly && !onCasesChange && (
              <p id="backup-help">
                {saveStatus === "Saved on this browser"
                  ? "Changes save automatically. Come back using this same browser and device. "
                  : "Browser saving is unavailable. Download a backup to keep your work. "}
                Keep a backup before clearing browser data or switching devices.
              </p>
            )}
          </div>
          {!readOnly && !onCasesChange && (
            <div className="backup-actions">
              <button
                className="backup-button"
                onClick={exportCases}
                aria-describedby={
                  !readOnly && !onCasesChange ? "backup-help" : undefined
                }
              >
                <DownloadSimple size={18} /> Download backup
              </button>
              {!readOnly && (
                <button onClick={() => upload.current?.click()}>
                  <UploadSimple size={18} /> Restore backup
                </button>
              )}
              <ModelInput
                hidden
                ref={upload}
                type="file"
                accept=".json,application/json"
                onChange={importCases}
              />
            </div>
          )}
        </div>
      )}
      {warning && (
        <div className="status-banner" role="alert">
          {warning}
          <button onClick={() => setWarning("")}>
            Save this fresh workspace
          </button>
        </div>
      )}
      {notice && (
        <div className="status-banner" role="status">
          {notice}
          {removed && (
            <button
              onClick={() => {
                setCases((p) => [...p, removed]);
                setActive(removed.id);
                setRemoved(null);
                setNotice("Case restored.");
              }}
            >
              Undo delete
            </button>
          )}
          <button
            className="icon-button"
            aria-label="Dismiss message"
            onClick={() => setNotice("")}
          >
            <X />
          </button>
        </div>
      )}
      <div className="workspace">
        <nav className="section-nav" aria-label="Calculator sections">
          {[
            ["baseline", "Starting point"],
            ["ns", "NeuroStar"],
            ["gb", "Greenbrook"],
            ["combined", "Consolidated"],
            ["shares", "Shares & EPS"],
            ["valuation", "Valuation"],
            ["peers", "Peers"],
            ...(readOnly
              ? []
              : [
                  publishControl ? ["share", "Share"] : null,
                  ["another", "More cases"],
                ]
            ).filter(Boolean),
          ].map(([id, label]) => (
            <a
              className={nav === id ? "active" : ""}
              href={`#${id}`}
              onClick={() => setNav(id)}
              key={id}
            >
              {label}
            </a>
          ))}
          {onOpenCommunity && !readOnly && (
            <button
              type="button"
              className="community-link"
              onClick={onOpenCommunity}
            >
              <UsersThree size={16} /> Community targets
            </button>
          )}
        </nav>
        <main id="main">
          {compare && (
            <Compare cases={cases} c={c} onClose={() => setCompare(false)} />
          )}
          {!readOnly && <SetupGuide />}
          <Baseline c={c} update={update} results={results} />
          <SegmentSection s="ns" {...commonProps} />
          <SegmentSection s="gb" {...commonProps} />
          <Consolidated {...commonProps} />
          <Shares {...commonProps} />
          <Valuation c={c} results={results} update={update} />
          <Peers c={c} results={results} />
          {!readOnly && (
            <FinishSection
              c={c}
              publishControl={publishControl}
              onDuplicate={duplicate}
              onNewCase={startFresh}
            />
          )}
          <footer>
            Neuronetics scenario workspace{" "}
            <span>Built for thoughtful assumptions.</span>
          </footer>
        </main>
      </div>
      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(false)}>
          <div
            className="modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-body"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === "Escape" && setConfirmDelete(false)}
          >
            <h2 id="delete-title">Delete “{c.name}”?</h2>
            <p id="delete-body">
              This removes the case and its assumptions and notes.
              {publishControl &&
                " If it’s shared with Community, it’s removed from there too."}{" "}
              You can undo straight after
              {publishControl ? ", but you’d need to share it again." : "."}
            </p>
            <div>
              <button autoFocus onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
              <button
                className="danger-button"
                onClick={() => {
                  setConfirmDelete(false);
                  removeCase();
                }}
              >
                <Trash size={16} /> Delete case
              </button>
            </div>
          </div>
        </div>
      )}
    </ReadOnlyContext.Provider>
  );
}
