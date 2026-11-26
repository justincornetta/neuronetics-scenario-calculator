import React, { useEffect, useMemo, useRef, useState } from "react";
import { cloudCall } from "./cloud.js";
import { format, parseBackup } from "./model.js";
import { usernameProblem } from "./accounts.js";
import {
  ALIAS_MAX,
  COMMUNITY_METRICS,
  COMMUNITY_YEARS,
  PUBLISH_NOTES_MAX,
  TAGS,
  communityTable,
} from "./community.js";

// "11/21/26" and "20:38": date and 24-hour time in the viewer's time zone,
// joined by `separator` (a line break in the table, a space in sentences).
export function whenUpdated(iso, separator = " ") {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  const two = (n) => String(n).padStart(2, "0");
  const date = `${two(d.getMonth() + 1)}/${two(d.getDate())}/${two(d.getFullYear() % 100)}`;
  const time = `${two(d.getHours())}:${two(d.getMinutes())}`;
  return `${date}${separator}${time}`;
}

function TagPill({ tag }) {
  if (!tag) return null;
  return <span className={`tag-pill tag-${tag}`}>{TAGS[tag]}</span>;
}

const statusText = (publication) =>
  !publication
    ? "Only you can see this case."
    : !publication.visible
      ? "Hidden from Community. Your sharing settings are kept."
      : publication.hideNumbers
        ? "Shared with Community: your target price only."
        : "Shared with Community. Members see your saved changes as you make them.";

function Check({ checked, onChange, title, hint, disabled }) {
  return (
    <label className="check-row">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        {title}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

// Section 8: share this case with Community, choosing what to hide. The
// server enforces every hide choice; nothing hidden is sent to members.
export function SharePanel({
  c,
  known,
  failed,
  publication,
  username,
  saved,
  onRetry,
  onChange,
}) {
  const [mode, setMode] = useState(publication?.visible ? "public" : "private"),
    [useAlias, setUseAlias] = useState(!!publication?.alias),
    [alias, setAlias] = useState(publication?.alias || ""),
    [newName, setNewName] = useState(""),
    [notes, setNotes] = useState(publication?.notes || ""),
    [hideName, setHideName] = useState(!!publication?.hideName),
    [hideNotes, setHideNotes] = useState(!!publication?.hideNotes),
    [hideNumbers, setHideNumbers] = useState(!!publication?.hideNumbers),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null),
    [done, setDone] = useState("");
  if (!known)
    return (
      <div className="share-panel" role={failed ? "alert" : undefined}>
        <p className="share-status">
          <span className="private-dot" />
          {failed
            ? "Couldn’t check whether this case is shared."
            : "Checking whether this case is shared…"}
        </p>
        {failed && (
          <button type="button" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    );
  async function run(task, message) {
    setBusy(true);
    setError(null);
    setDone("");
    try {
      await task();
      setDone(message);
    } catch (e) {
      setError({ message: e.message, field: e.field });
    }
    setBusy(false);
  }
  const aliasError = error?.field === "alias" ? error.message : "";
  const nameError = error?.field === "username" ? error.message : "";
  // Members who signed up without a username pick one the first time they
  // share under their own name.
  const needsName = !username && !hideName && !useAlias;
  const shownAs = hideName
    ? "Anonymous member"
    : useAlias
      ? alias.trim() || "your chosen name"
      : username || newName.trim() || "your username";
  const sees = hideNumbers
    ? `Members see your target price for each year, under ${shownAs}. Your assumptions, results and notes stay private.`
    : `Members can open this case read-only, under ${shownAs}, and expand every calculation${hideNotes ? ". Your row notes stay private" : ", including your row notes"}. It stays live: they see your saved changes. Nobody else can edit it.`;
  return (
    <form
      className="share-panel"
      onSubmit={(e) => {
        e.preventDefault();
        if (needsName && usernameProblem(newName)) {
          setDone("");
          setError({ message: usernameProblem(newName), field: "username" });
          return;
        }
        run(
          async () => {
            const { publication: next, username: name } = await cloudCall(
              "publish",
              {
                caseId: c.id,
                ...(needsName ? { username: newName } : {}),
                settings: {
                  visible: true,
                  alias: useAlias && !hideName ? alias : "",
                  tag: "",
                  notes,
                  hideName,
                  hideNotes,
                  hideNumbers,
                },
              },
            );
            onChange(next, name);
          },
          publication ? "Sharing settings saved." : "Shared with Community.",
        );
      }}
    >
      <fieldset>
        <legend>Who can see this case?</legend>
        <label className="check-row">
          <input
            type="radio"
            name="share-mode"
            checked={mode === "private"}
            onChange={() => {
              setMode("private");
              setDone("");
            }}
          />
          <span>
            Private
            <small>Only you can see it.</small>
          </span>
        </label>
        <label className="check-row">
          <input
            type="radio"
            name="share-mode"
            checked={mode === "public"}
            onChange={() => {
              setMode("public");
              setDone("");
            }}
          />
          <span>
            Share with Community
            <small>Members can see it. You choose how much.</small>
          </span>
        </label>
      </fieldset>
      {mode === "private" ? (
        <div className="share-private">
          {publication?.visible ? (
            <>
              <p>
                This case is currently shared with Community. Make it private to
                remove it from Community.
              </p>
              <div className="share-actions">
                <button
                  type="button"
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await cloudCall("unpublish", { caseId: c.id });
                      onChange(null);
                    }, "")
                  }
                >
                  {busy ? "Saving…" : "Make private"}
                </button>
              </div>
              {error && (
                <p className="field-error" role="alert">
                  {error.message}
                </p>
              )}
            </>
          ) : (
            <p className="share-status" role="status">
              <span className="private-dot" />
              This case is private. Only you can see it. No one else, including
              other members, can see your model, numbers or notes.
            </p>
          )}
        </div>
      ) : (
        <>
          <p className="share-status" role="status">
            <span
              className={publication?.visible ? "published-dot" : "private-dot"}
            />
            {publication?.visible
              ? statusText(publication)
              : "Not shared yet. Choose what to share, then select Share with Community."}
          </p>
          <fieldset>
            <legend>Choose what you share</legend>
            <Check
              checked={hideName}
              onChange={setHideName}
              title="Hide my name"
              hint="Shown as “Anonymous member”."
            />
            <Check
              checked={hideNotes || hideNumbers}
              disabled={hideNumbers}
              onChange={setHideNotes}
              title="Hide my notes"
              hint="Your row notes stay private. The starter guidance notes still show."
            />
            <Check
              checked={hideNumbers}
              onChange={setHideNumbers}
              title="Hide my numbers"
              hint="Only show my target price. Members can’t open the model."
            />
          </fieldset>
          {!hideName && (
            <fieldset>
              <legend>Show my name as</legend>
              <label className="check-row">
                <input
                  type="radio"
                  name="shown-as"
                  checked={!useAlias}
                  onChange={() => setUseAlias(false)}
                />
                <span>
                  {username ? `My username (${username})` : "A username"}
                </span>
              </label>
              {needsName && (
                <label className="alias-field">
                  <span className="sr-only">Choose a username</span>
                  <input
                    maxLength={24}
                    value={newName}
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="Choose a username"
                    aria-invalid={nameError ? true : undefined}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                  {nameError ? (
                    <small className="field-error">{nameError}</small>
                  ) : (
                    <small className="field-hint">
                      3–24 letters, numbers or underscores. Used on every case
                      you share under your name, and can’t be changed later.
                    </small>
                  )}
                </label>
              )}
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
                      Cases you share under this name are grouped together.
                    </small>
                  )}
                </label>
              )}
            </fieldset>
          )}
          <label className="share-note">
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
          <p className="publish-explainer">{sees}</p>
          {error && !aliasError && !nameError && (
            <p className="field-error" role="alert">
              {error.message}
            </p>
          )}
          {!saved && (
            <p className="field-hint" role="status">
              Waiting for your latest changes to save…
            </p>
          )}
          {done && !error && (
            <p className="share-done" role="status">
              {done}
            </p>
          )}
          <div className="share-actions">
            <button
              className="primary"
              type="submit"
              disabled={
                busy ||
                !saved ||
                (useAlias && !hideName && !alias.trim()) ||
                (needsName && !newName.trim())
              }
            >
              {busy
                ? "Saving…"
                : publication
                  ? "Save sharing settings"
                  : "Share with Community"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}

// Old published copies may predate a model change: upgrade them the same way
// a backup is upgraded, and leave out any that no longer validate.
function upgrade(entries) {
  return entries.flatMap((e) => {
    if (!e.snapshot) return [e];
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
    [needsShare, setNeedsShare] = useState(false),
    [year, setYear] = useState(2028),
    [attempt, setAttempt] = useState(0);
  const heading = useRef(null);
  useEffect(() => {
    let live = true;
    setError("");
    cloudCall("community")
      .then((d) => live && setEntries(upgrade(d.entries)))
      .catch((e) => {
        if (!live) return;
        setNeedsShare(e.needsShare);
        setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  useEffect(() => heading.current?.focus(), []);
  const table = useMemo(
    () => (entries ? communityTable(entries, year) : null),
    [entries, year],
  );
  const cell = (r, m, hidden) => (
    <td key={m.key} className="num">
      {hidden && m.key !== "price" ? (
        <span className="hidden-value">Hidden</span>
      ) : (
        format(r[m.key], m.unit, m.unit === "eps" ? 2 : undefined)
      )}
    </td>
  );
  return (
    <main className="community-page" id="main">
      <button type="button" className="back-link" onClick={onOpenMine}>
        ← Back to my model
      </button>
      <header className="community-head">
        <div>
          <h1 ref={heading} tabIndex={-1}>
            Community targets
          </h1>
          <p>
            Cases that members have shared. Open one to see its full model,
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
      {needsShare ? (
        <div className="community-empty">
          <h2>Share a model to see community targets</h2>
          <p>{error}</p>
          <button className="primary" onClick={onOpenMine}>
            Go to my model
          </button>
        </div>
      ) : error ? (
        <div className="cloud-alert" role="alert">
          <strong>Could not load Community.</strong>
          <p>{error}</p>
          <button onClick={() => setAttempt((a) => a + 1)}>Try again</button>
        </div>
      ) : !table ? (
        <p className="table-note">Loading published scenarios…</p>
      ) : !table.count ? (
        <div className="community-empty">
          <h2>Nothing shared yet</h2>
          <p>
            Open one of your cases and go to{" "}
            <strong>8. Share with the community</strong> at the end of the
            model. It will show up here for every member.
          </p>
          <button className="primary" onClick={onOpenMine}>
            Go to my model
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
                      {r.snapshot ? (
                        <button
                          type="button"
                          className="case-link"
                          onClick={() => onView(r)}
                        >
                          {r.name}
                        </button>
                      ) : (
                        <span className="case-name">{r.name}</span>
                      )}
                      <TagPill tag={r.tag} />
                      {r.notes && <p className="case-note">{r.notes}</p>}
                    </th>
                    {COMMUNITY_METRICS.map((m) =>
                      cell(r.metrics, m, !r.snapshot),
                    )}
                    <td className="updated">
                      {whenUpdated(r.updatedAt, "\n")}
                    </td>
                    <td>
                      {r.snapshot ? (
                        <button
                          type="button"
                          onClick={() => onView(r)}
                          aria-label={`View ${r.name}`}
                        >
                          View
                        </button>
                      ) : (
                        <span className="price-only">Target price only</span>
                      )}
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
