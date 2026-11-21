import React, { useEffect, useMemo, useRef, useState } from "react";
import { cloudCall } from "./cloud.js";
import { format, parseBackup } from "./model.js";
import {
  ALIAS_MAX,
  COMMUNITY_METRICS,
  COMMUNITY_YEARS,
  PUBLISH_NOTES_MAX,
  TAGS,
  communityTable,
} from "./community.js";

export function whenUpdated(iso) {
  const then = new Date(iso);
  const days = Math.floor(
    (new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) /
      864e5,
  );
  if (days <= 0)
    return `today, ${then.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return then.toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function TagPill({ tag }) {
  if (!tag) return null;
  return <span className={`tag-pill tag-${tag}`}>{TAGS[tag]}</span>;
}

// Whether this case is private or published, with a way into the publish
// settings. "cta" is the larger version at the end of the model.
export function PublishStatus({
  known,
  failed,
  publication,
  onOpen,
  onRetry,
  variant,
}) {
  const cta = variant === "cta";
  if (!known)
    return (
      <div className={cta ? "share-cta" : "publish-status"}>
        <button
          type="button"
          className={cta ? "primary publish-button" : "publish-button"}
          onClick={failed ? onRetry : undefined}
          disabled={!failed}
          title={
            failed
              ? "Couldn’t check whether this case is published. Try again."
              : undefined
          }
        >
          <span className="private-dot" />{" "}
          {failed
            ? "Publish · retry"
            : cta
              ? "Share with Community"
              : "Publish"}
        </button>
        {cta && (
          <p role={failed ? "alert" : undefined}>
            {failed
              ? "Couldn’t check whether this case is published."
              : "Checking whether this case is published…"}
          </p>
        )}
      </div>
    );
  const visible = publication?.visible;
  const hint = !publication
    ? "Only you can see this case."
    : visible
      ? "Published to Community. Members see your saved changes as you make them."
      : "Hidden from Community. Your publish settings are kept.";
  if (cta)
    return (
      <div className="share-cta">
        <button
          type="button"
          className={publication ? "publish-button" : "primary publish-button"}
          onClick={onOpen}
        >
          {publication ? "Sharing settings" : "Share with Community"}
        </button>
        <p>
          <span className={visible ? "published-dot" : "private-dot"} /> {hint}
        </p>
      </div>
    );
  return (
    <button
      type="button"
      className="publish-button"
      onClick={onOpen}
      title={hint}
      aria-label={`${!publication ? "Publish" : visible ? "Published" : "Hidden"}. ${hint}`}
    >
      <span className={visible ? "published-dot" : "private-dot"} />
      {!publication ? "Publish" : visible ? "Published" : "Hidden"}
    </button>
  );
}

function trapTab(e) {
  if (e.key !== "Tab") return;
  const nodes = [
    ...e.currentTarget.querySelectorAll("input,button,textarea"),
  ].filter((n) => !n.disabled);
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

export function PublishDialog({
  c,
  publication,
  username,
  saved,
  onClose,
  onChange,
}) {
  const [visible, setVisible] = useState(publication?.visible ?? true),
    [useAlias, setUseAlias] = useState(!!publication?.alias),
    [alias, setAlias] = useState(publication?.alias || ""),
    [tag, setTag] = useState(publication?.tag || ""),
    [notes, setNotes] = useState(publication?.notes || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null);
  async function run(task) {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError({ message: e.message, field: e.field });
      setBusy(false);
    }
  }
  const aliasError = error?.field === "alias" ? error.message : "";
  return (
    <div className="modal-backdrop" onClick={busy ? undefined : onClose}>
      <form
        className="modal publish-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !busy) onClose();
          trapTab(e);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const { publication: next } = await cloudCall("publish", {
              caseId: c.id,
              settings: {
                visible,
                alias: useAlias ? alias : "",
                tag,
                notes,
              },
            });
            onChange(next);
          });
        }}
      >
        <h2 id="publish-title">
          {publication ? "Publish settings" : "Publish to Community"}
        </h2>
        <p className="publish-case">“{c.name}”</p>
        <p className="publish-explainer">
          Members can open this case read-only and expand every calculation,
          including your row notes. It stays live: when you edit the case, they
          see the saved changes. Nobody else can edit it.
        </p>
        {publication && (
          <label className="check-row">
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
            />
            <span>
              Show in Community
              <small>Untick to hide it for now and keep these settings.</small>
            </span>
          </label>
        )}
        <fieldset>
          <legend>Show my name as</legend>
          <label className="check-row">
            <input
              type="radio"
              name="shown-as"
              checked={!useAlias}
              onChange={() => setUseAlias(false)}
            />
            <span>My username ({username})</span>
          </label>
          <label className="check-row">
            <input
              type="radio"
              name="shown-as"
              checked={useAlias}
              onChange={() => setUseAlias(true)}
            />
            <span>A different name</span>
          </label>
          {useAlias && (
            <label className="alias-field">
              <span className="sr-only">Name to show</span>
              <input
                autoFocus
                maxLength={ALIAS_MAX}
                value={alias}
                placeholder="For example, Clinic watcher"
                aria-invalid={aliasError ? true : undefined}
                onChange={(e) => setAlias(e.target.value)}
              />
              {aliasError ? (
                <small className="field-error">{aliasError}</small>
              ) : (
                <small className="field-hint">
                  Cases you publish under this name are grouped together.
                </small>
              )}
            </label>
          )}
        </fieldset>
        <fieldset>
          <legend>Label (optional)</legend>
          <div className="segmented tag-choice">
            {[["", "None"], ...Object.entries(TAGS)].map(([k, l]) => (
              <button
                type="button"
                key={k || "none"}
                aria-pressed={tag === k}
                onClick={() => setTag(k)}
              >
                {l}
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          Note for viewers (optional)
          <textarea
            maxLength={PUBLISH_NOTES_MAX}
            value={notes}
            placeholder="What is the main idea behind this case?"
            onChange={(e) => setNotes(e.target.value)}
          />
          <small className="field-hint">
            {notes.length} / {PUBLISH_NOTES_MAX}
          </small>
        </label>
        {error && !aliasError && (
          <p className="field-error" role="alert">
            {error.message}
          </p>
        )}
        {!saved && (
          <p className="field-hint" role="status">
            Waiting for your latest changes to save…
          </p>
        )}
        <div>
          {publication && (
            <button
              type="button"
              className="unpublish"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await cloudCall("unpublish", { caseId: c.id });
                  onChange(null);
                })
              }
            >
              Unpublish
            </button>
          )}
          <button type="button" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button
            className="primary"
            type="submit"
            disabled={busy || !saved || (useAlias && !alias.trim())}
          >
            {busy ? "Saving…" : publication ? "Save settings" : "Publish"}
          </button>
        </div>
      </form>
    </div>
  );
}

// Old published copies may predate a model change: upgrade them the same way
// a backup is upgraded, and leave out any that no longer validate.
function upgrade(entries) {
  return entries.flatMap((e) => {
    try {
      const [snapshot] = parseBackup(
        JSON.stringify({ version: 1, cases: [e.snapshot] }),
      );
      return [{ ...e, snapshot }];
    } catch {
      return [];
    }
  });
}

export function CommunityPage({ onView, onOpenMine }) {
  const [entries, setEntries] = useState(null),
    [error, setError] = useState(""),
    [year, setYear] = useState(2028),
    [attempt, setAttempt] = useState(0);
  const heading = useRef(null);
  useEffect(() => {
    let live = true;
    setError("");
    cloudCall("community")
      .then((d) => live && setEntries(upgrade(d.entries)))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [attempt]);
  useEffect(() => heading.current?.focus(), []);
  const table = useMemo(
    () => (entries ? communityTable(entries, year) : null),
    [entries, year],
  );
  const cell = (r, m) => (
    <td key={m.key} className="num">
      {format(r[m.key], m.unit)}
    </td>
  );
  return (
    <main className="community-page" id="main">
      <header className="community-head">
        <div>
          <h1 ref={heading} tabIndex={-1}>
            Community scenarios
          </h1>
          <p>
            Cases that members have published. Open one to see its full model,
            read-only. Numbers update when their owners save changes.
          </p>
        </div>
        <div className="community-year">
          <span id="community-year-label">Show figures for</span>
          <div
            className="segmented"
            role="group"
            aria-labelledby="community-year-label"
          >
            {COMMUNITY_YEARS.map((y) => (
              <button
                type="button"
                key={y}
                aria-pressed={year === y}
                onClick={() => setYear(y)}
              >
                FY{y}E
              </button>
            ))}
          </div>
        </div>
      </header>
      {error ? (
        <div className="cloud-alert" role="alert">
          <strong>Could not load Community.</strong>
          <p>{error}</p>
          <button onClick={() => setAttempt((a) => a + 1)}>Try again</button>
        </div>
      ) : !table ? (
        <p className="table-note">Loading published scenarios…</p>
      ) : !table.count ? (
        <div className="community-empty">
          <h2>Nothing published yet</h2>
          <p>
            Open one of your cases and choose{" "}
            <strong>Publish to Community</strong> below the summary numbers. It
            will show up here for every member.
          </p>
          <button className="primary" onClick={onOpenMine}>
            Go to my scenarios
          </button>
        </div>
      ) : (
        <div className="table-scroll community-scroll">
          <table className="community-table">
            <caption className="sr-only">
              Published scenarios, FY{year}E figures in $ millions except EPS
              and price
            </caption>
            <thead>
              <tr>
                <th scope="col">Scenario</th>
                {COMMUNITY_METRICS.map((m) => (
                  <th scope="col" className="num" key={m.key}>
                    {m.label}
                  </th>
                ))}
                <th scope="col">Updated</th>
                <th scope="col">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="median-row">
                <th scope="row">
                  Community median
                  <small>
                    Middle value of {table.count} published case
                    {table.count === 1 ? "" : "s"}
                  </small>
                </th>
                {COMMUNITY_METRICS.map((m) => cell(table.medians, m))}
                <td />
                <td />
              </tr>
            </tbody>
            {table.groups.map((g) => (
              <tbody key={g.key}>
                <tr className="person-row">
                  <th scope="rowgroup" colSpan={COMMUNITY_METRICS.length + 3}>
                    {g.shownAs}
                    {g.mine && <span className="you-badge">You</span>}
                    <small>
                      {g.rows.length} case{g.rows.length === 1 ? "" : "s"}
                    </small>
                  </th>
                </tr>
                {g.rows.map((r) => (
                  <tr key={r.id} className="case-row">
                    <th scope="row">
                      <button
                        type="button"
                        className="case-link"
                        onClick={() => onView(r)}
                      >
                        {r.name}
                      </button>
                      <TagPill tag={r.tag} />
                      {r.notes && <p className="case-note">{r.notes}</p>}
                    </th>
                    {COMMUNITY_METRICS.map((m) => cell(r.metrics, m))}
                    <td className="updated">{whenUpdated(r.updatedAt)}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => onView(r)}
                        aria-label={`View ${r.name}`}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}
      {table?.count > 0 && (
        <p className="table-note community-foot">
          Implied price uses each case’s own valuation method and multiple.
          Dollar figures are in millions, except EPS and price.
        </p>
      )}
    </main>
  );
}

export function ViewingBanner({ entry, onBack }) {
  return (
    <div className="viewing-banner">
      <button type="button" onClick={onBack}>
        ← Back to Community
      </button>
      <div>
        <strong>
          {entry.name} <TagPill tag={entry.tag} />
        </strong>
        <span>
          Published by {entry.shownAs}
          {entry.mine ? " (you)" : ""} · updated {whenUpdated(entry.updatedAt)}{" "}
          · read-only
        </span>
        {entry.notes && <p className="viewing-note">{entry.notes}</p>}
      </div>
    </div>
  );
}
