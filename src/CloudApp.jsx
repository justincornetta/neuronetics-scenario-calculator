import React, { useCallback, useEffect, useRef, useState } from "react";
import { App, STORAGE } from "./App.jsx";
import {
  cloudCall,
  cloudConfigured,
  resetLanding,
  resetLinkError,
  supabase,
} from "./cloud.js";
import { parseBackup } from "./model.js";
import { createSaveQueue } from "./save-queue.js";
import { CommunityPage, SharePanel, ViewingBanner } from "./Community.jsx";
import {
  INVITE_DAYS,
  PASSWORD_MIN,
  emailProblem,
  isInviteCode,
  normalizeEmail,
  passwordProblem,
  usernameProblem,
} from "./accounts.js";

const recoveryKey = (id) => `neuronetics-cloud-recovery-${id}`;
const movedKey = (id) => `neuronetics-browser-cases-handled-${id}`;
const backup = (cases) => ({ version: 1, cases });
const today = () => new Date().toISOString().slice(0, 10);

function download(data, name = "neuronetics-recovery.json") {
  const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  const url = URL.createObjectURL(
    new Blob([text], {
      type: typeof data === "string" ? "text/plain" : "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* optional */
  }
}
function browserCases() {
  const raw = readStorage(STORAGE);
  if (!raw) return null;
  try {
    const cases = parseBackup(raw);
    return cases.length ? cases : null;
  } catch {
    return null;
  }
}
function signIn(email, password) {
  return supabase.auth.signInWithPassword({
    email: normalizeEmail(email),
    password,
  });
}
function EmailField({ value, onChange, error, hint }) {
  return (
    <Field
      label="Email"
      type="email"
      autoComplete="email"
      autoCapitalize="none"
      spellCheck={false}
      required
      hint={hint}
      error={error}
      value={value}
      onChange={onChange}
    />
  );
}
function clearUrl() {
  history.replaceState({}, "", location.pathname + location.hash);
}

function Card({ title, children }) {
  return (
    <main className="account-page">
      <div className="account-card">
        <span className="eyebrow">NEURONETICS / SCENARIO WORKSPACE</span>
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}
function Field({ label, hint, error, ...input }) {
  return (
    <label>
      {label}
      <input {...input} aria-invalid={error ? true : undefined} />
      {error ? (
        <small className="field-error">{error}</small>
      ) : (
        hint && <small className="field-hint">{hint}</small>
      )}
    </label>
  );
}
function PasswordPair({ password, confirm, setPassword, setConfirm, label }) {
  return (
    <>
      <Field
        label={label || "Password"}
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN}
        required
        hint={`At least ${PASSWORD_MIN} characters. Anything goes.`}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Field
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN}
        required
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
      />
    </>
  );
}
function checkPasswords(password, confirm) {
  return (
    passwordProblem(password) ||
    (password !== confirm ? "The passwords don’t match." : "")
  );
}

function SignIn({ onForgot }) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error)
      setMessage(
        error.status === 429
          ? "Too many sign-in attempts. Wait a minute and try again."
          : "That email and password don’t match.",
      );
  }
  return (
    <Card title="Your scenarios, saved.">
      <p>Sign in to open your scenarios on any device.</p>
      <form onSubmit={submit}>
        <EmailField value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="primary" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
      <p className="account-links">
        <button type="button" className="link-button" onClick={onForgot}>
          Forgot your password?
        </button>
      </p>
      <p className="table-note">
        Invite only. To join, ask the owner for an invite link.
      </p>
    </Card>
  );
}

function Join({ code }) {
  const [email, setEmail] = useState(""),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [errors, setErrors] = useState({}),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const found = {
      email: emailProblem(email),
      username: usernameProblem(username),
    };
    setErrors(found);
    const issue =
      found.email || found.username ? "" : checkPasswords(password, confirm);
    setMessage(issue);
    if (found.email || found.username || issue) return;
    setBusy(true);
    try {
      const result = await cloudCall("join", {
        code,
        email,
        username,
        password,
      });
      clearUrl();
      const { error } = await signIn(result.email, password);
      if (error)
        setMessage(
          "Your account is ready. Sign in with your email and password.",
        );
    } catch (err) {
      if (err.field) setErrors({ [err.field]: err.message });
      else setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card title="You’re invited">
      <p>
        Create your account. Your scenarios stay private to you, and your email
        is never shown to other people.
      </p>
      <form onSubmit={submit} noValidate>
        <EmailField
          value={email}
          error={errors.email}
          hint="You sign in with this. Reset links are sent here."
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors({ ...errors, email: "" });
          }}
        />
        <Field
          label="Username"
          autoComplete="nickname"
          autoCapitalize="none"
          spellCheck={false}
          required
          hint="3–24 letters, numbers or underscores. Shown instead of your email."
          error={errors.username}
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setErrors({ ...errors, username: "" });
          }}
        />
        <PasswordPair
          password={password}
          confirm={confirm}
          setPassword={setPassword}
          setConfirm={setConfirm}
        />
        <button className="primary" disabled={busy}>
          {busy ? "Creating your account…" : "Create account"}
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
    </Card>
  );
}

function ForgotPassword({ onBack, linkError }) {
  const [email, setEmail] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState(linkError || ""),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const issue = emailProblem(email);
    setError(issue);
    if (issue) return;
    setBusy(true);
    setMessage("");
    const { error: sendError } = await supabase.auth.resetPasswordForEmail(
      normalizeEmail(email),
      { redirectTo: `${location.origin}/` },
    );
    setBusy(false);
    // Same reply whether or not an account uses this email.
    if (sendError?.status === 429)
      setMessage(
        "Too many reset requests. Wait a few minutes, then try again.",
      );
    else if (sendError)
      setMessage("Could not send the reset email. Try again in a moment.");
    else setSent(true);
  }
  return (
    <Card title="Reset your password">
      {sent ? (
        <p role="status">
          If an account uses <strong>{normalizeEmail(email)}</strong>, a reset
          link is on its way. It works once and expires after an hour. Check
          your spam folder if it doesn’t arrive in a few minutes.
        </p>
      ) : (
        <>
          <p>
            Enter your email and we’ll send you a link to choose a new password.
          </p>
          <form onSubmit={submit} noValidate>
            <EmailField
              value={email}
              error={error}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
            />
            <button className="primary" disabled={busy}>
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </form>
        </>
      )}
      {message && <p role="alert">{message}</p>}
      <p className="account-links">
        <button type="button" className="link-button" onClick={onBack}>
          Back to sign in
        </button>
      </p>
    </Card>
  );
}

// Reached from the reset email: the link signs the person in for this one
// purpose, then they choose a new password before the workspace opens.
function NewPassword({ email, onDone }) {
  const [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const issue = checkPasswords(password, confirm);
    setMessage(issue);
    if (issue) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error)
      setMessage(
        error.code === "same_password"
          ? "Choose a password different from your old one."
          : "Could not save your new password. Request a new reset link and try again.",
      );
    else onDone();
  }
  return (
    <Card title="Choose a new password">
      <p>
        For <strong>{email}</strong>.
      </p>
      <form onSubmit={submit} noValidate>
        <PasswordPair
          label="New password"
          password={password}
          confirm={confirm}
          setPassword={setPassword}
          setConfirm={setConfirm}
        />
        <button className="primary" disabled={busy}>
          {busy ? "Saving…" : "Save password and open my scenarios"}
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
    </Card>
  );
}

// Shown when someone opens Community targets before sharing a model.
function ShareFirstDialog({ onClose, onShare }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal share-first"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-first-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
      >
        <h2 id="share-first-title">Share a model to see community targets</h2>
        <p>
          Community targets are open to members who share. Create a model and
          share at least one with the community to see everyone else’s price
          targets.
        </p>
        <p className="field-hint">
          You choose how much to show: you can hide your name, your notes, or
          everything except your target price.
        </p>
        <div>
          <button type="button" onClick={onClose}>
            Not now
          </button>
          <button type="button" className="primary" autoFocus onClick={onShare}>
            Go to sharing
          </button>
        </div>
      </div>
    </div>
  );
}

function PanelShell({ title, onClose, children, headingRef }) {
  return (
    <section className="account-panel" aria-label={title}>
      <div className="panel-heading">
        <h2 ref={headingRef} tabIndex={-1}>
          {title}
        </h2>
        {onClose && (
          <button type="button" onClick={onClose}>
            Close
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function AccountPanel({
  username,
  email: sessionEmail,
  onClose,
  headingRef,
  canSignOut,
  onInvites,
}) {
  const [current, setCurrent] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [email, setEmail] = useState(sessionEmail);
  // A session issued before the account's email changed still carries the old
  // address, so ask the server for the current one.
  useEffect(() => {
    let live = true;
    supabase.auth.getUser().then(({ data }) => {
      if (live && data.user?.email) setEmail(data.user.email);
    });
    return () => {
      live = false;
    };
  }, []);
  async function changePassword(e) {
    e.preventDefault();
    const issue = checkPasswords(password, confirm);
    setMessage(issue);
    if (issue) return;
    setBusy(true);
    try {
      const check = await signIn(email, current);
      if (check.error) throw Error("Your current password isn’t right.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error)
        throw Error(
          error.code === "same_password"
            ? "Choose a password different from your current one."
            : "Could not change your password. Try again.",
        );
      setCurrent("");
      setPassword("");
      setConfirm("");
      setMessage("Password changed.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <PanelShell title="Your account" onClose={onClose} headingRef={headingRef}>
      <p>
        Signed in as <strong>{username || email}</strong>
        {username && <> · {email}</>}
      </p>
      {onInvites && (
        <p>
          <button type="button" onClick={onInvites}>
            Invite people
          </button>
        </p>
      )}
      <div className="account-grid">
        <form onSubmit={changePassword} noValidate>
          <h3>Change password</h3>
          <Field
            label="Current password"
            type="password"
            autoComplete="current-password"
            required
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
          <PasswordPair
            label="New password"
            password={password}
            confirm={confirm}
            setPassword={setPassword}
            setConfirm={setConfirm}
          />
          <button className="primary" disabled={busy}>
            Change password
          </button>
        </form>
        <div>
          <h3>Forgot your password later?</h3>
          <p>
            Use “Forgot your password?” on the sign-in page. A reset link goes
            to {email}.
          </p>
          <h3>Sign out</h3>
          <button
            type="button"
            disabled={busy || !canSignOut}
            onClick={() => supabase.auth.signOut()}
          >
            Sign out
          </button>
          {!canSignOut && (
            <p className="table-note">Waiting for your changes to save…</p>
          )}
        </div>
      </div>
      {message && <p role="status">{message}</p>}
    </PanelShell>
  );
}

function inviteStatus(i) {
  if (i.usedAt) return `Joined as ${i.usedBy || "a member"}`;
  if (i.revoked) return "Cancelled";
  if (new Date(i.expiresAt) <= new Date()) return "Expired";
  return `Open until ${new Date(i.expiresAt).toLocaleDateString()}`;
}

function InvitesPanel({ onClose, headingRef, self }) {
  const [invites, setInvites] = useState([]),
    [members, setMembers] = useState([]),
    [label, setLabel] = useState(""),
    [link, setLink] = useState(null),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(true);
  const refresh = useCallback(async () => {
    const [i, m] = await Promise.all([
      cloudCall("invites"),
      cloudCall("members"),
    ]);
    setInvites(i.invites);
    setMembers(m.members);
  }, []);
  async function run(fn) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let live = true;
    refresh()
      .catch((err) => live && setMessage(err.message))
      .finally(() => live && setBusy(false));
    return () => {
      live = false;
    };
  }, [refresh]);
  return (
    <PanelShell title="Invites" onClose={onClose} headingRef={headingRef}>
      <p>
        Create a link and send it yourself. Each link works once and expires
        after {INVITE_DAYS} days. The person enters their email and picks a
        username and password.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const result = await cloudCall("invite", { label });
            setLink({
              url: `${location.origin}/?join=${result.code}`,
              label: label.trim(),
            });
            setLabel("");
            await refresh();
          });
        }}
      >
        <Field
          label="Who is it for? (optional, only you see this)"
          maxLength={60}
          value={label}
          disabled={busy}
          onChange={(e) => setLabel(e.target.value)}
        />
        <button className="primary" disabled={busy}>
          Create invite link
        </button>
      </form>
      {link && (
        <div className="share-link">
          <label>
            {link.label ? `Invite link for ${link.label}` : "Invite link"}
            <input
              readOnly
              value={link.url}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <button
            type="button"
            onClick={() =>
              run(async () => {
                await navigator.clipboard.writeText(link.url);
                setMessage("Link copied.");
              })
            }
          >
            Copy link
          </button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
      <h3>Invite links</h3>
      {invites.length ? (
        <ul className="account-list">
          {invites.map((i) => {
            const open =
              !i.usedAt && !i.revoked && new Date(i.expiresAt) > new Date();
            return (
              <li key={i.id}>
                <span>
                  {i.label || "Invite"}
                  <small>
                    {inviteStatus(i)} · created{" "}
                    {new Date(i.createdAt).toLocaleDateString()}
                  </small>
                </span>
                {open && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await cloudCall("revokeInvite", { id: i.id });
                        await refresh();
                      })
                    }
                  >
                    Cancel invite
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="table-note">{busy ? "Loading…" : "No invites yet."}</p>
      )}
      <h3>Members</h3>
      <ul className="account-list">
        {members.map((m) => (
          <li key={m.user_id}>
            <span>
              {m.username || "(username not set yet)"}
              {m.username === self && " (you)"}
              <small>
                {m.email && <>{m.email} · </>}
                {m.role === "owner"
                  ? "Owner"
                  : m.active
                    ? `Member since ${new Date(m.created_at).toLocaleDateString()}`
                    : "Access removed"}
              </small>
            </span>
            {m.role !== "owner" && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await cloudCall("access", {
                      userId: m.user_id,
                      active: !m.active,
                    });
                    await refresh();
                  })
                }
              >
                {m.active ? "Remove access" : "Restore access"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </PanelShell>
  );
}

// Offered once per account and browser: bring the cases this browser saved
// without an account into the account, replacing what the account holds.
function MovePrompt({ local, account, onMove, onDismiss }) {
  const names = (cases) =>
    cases
      .map((c) => c.name)
      .slice(0, 4)
      .join(", ") + (cases.length > 4 ? `, +${cases.length - 4} more` : "");
  return (
    <div className="cloud-alert move-prompt">
      <strong>
        This browser has {local.length} case{local.length === 1 ? "" : "s"}{" "}
        saved without an account.
      </strong>
      <p>
        Move them into your account so they’re saved and available on any
        device: {names(local)}. They replace what your account holds now (
        {names(account)}); a backup of those downloads first. The copy in this
        browser is left as it is.
      </p>
      <div className="recovery-actions">
        <button type="button" className="primary" onClick={onMove}>
          Download backup and move cases
        </button>
        <button type="button" onClick={onDismiss}>
          Keep my account’s cases
        </button>
      </div>
    </div>
  );
}

function CloudWorkspace({ session }) {
  const [loaded, setLoaded] = useState(null),
    [appKey, setAppKey] = useState(0),
    [loadError, setLoadError] = useState(""),
    [status, setStatus] = useState("Loading your scenarios…"),
    [saveError, setSaveError] = useState(null),
    [panel, setPanel] = useState(""),
    [recovery, setRecovery] = useState(null),
    [moveOffer, setMoveOffer] = useState(null),
    [view, setView] = useState("mine"),
    [viewing, setViewing] = useState(null),
    [activeCase, setActiveCase] = useState(undefined),
    // null until loaded; "error" if it could not be checked. Never assume
    // a case is private when its status is unknown.
    [publications, setPublications] = useState(null),
    [pubAttempt, setPubAttempt] = useState(0),
    [marketQuote, setMarketQuote] = useState(null),
    [shareGate, setShareGate] = useState(false),
    [liveAnalysts, setLiveAnalysts] = useState(null);
  const queue = useRef(null),
    current = useRef(null),
    lastSaved = useRef(""),
    panelHeading = useRef(null),
    panelTrigger = useRef(null);
  const uid = session.user.id;
  useEffect(() => {
    let live = true;
    cloudCall("load")
      .then((data) => {
        const cases = parseBackup(JSON.stringify(data.document));
        if (!live) return;
        let local = null;
        try {
          const raw = readStorage(recoveryKey(uid));
          if (raw) {
            const parsed = JSON.parse(raw);
            if (
              parsed.pending &&
              JSON.stringify(parsed.document) !== JSON.stringify(data.document)
            )
              local = parsed.document;
          }
        } catch {
          /* The saved copy is still available. */
        }
        current.current = backup(cases);
        lastSaved.current = JSON.stringify(current.current);
        queue.current = createSaveQueue({
          revision: data.revision,
          save: (document, revision) =>
            cloudCall("save", { document, revision }),
          onStatus: (state, error) => {
            if (!live) return;
            setStatus(
              state === "saved"
                ? "Saved to your account"
                : state === "saving"
                  ? "Saving to your account…"
                  : "Not saved",
            );
            setSaveError(error || null);
          },
          onSaved: (document) => {
            lastSaved.current = JSON.stringify(document);
            writeStorage(
              recoveryKey(uid),
              JSON.stringify({
                document: current.current,
                pending: JSON.stringify(current.current) !== lastSaved.current,
              }),
            );
          },
        });
        const browser = browserCases();
        if (
          browser &&
          !readStorage(movedKey(uid)) &&
          JSON.stringify(browser) !== JSON.stringify(cases)
        )
          setMoveOffer(browser);
        setRecovery(local);
        setLoaded({ ...data, cases });
        setStatus("Saved to your account");
      })
      .catch((e) => {
        if (live) setLoadError(e.message);
      });
    return () => {
      live = false;
    };
  }, [uid]);
  useEffect(() => {
    if (!loaded) return;
    let live = true;
    cloudCall("publications")
      .then(
        (d) =>
          live &&
          setPublications(
            Object.fromEntries(d.publications.map((p) => [p.caseId, p])),
          ),
      )
      .catch(() => live && setPublications("error"));
    return () => {
      live = false;
    };
  }, [loaded, pubAttempt]);
  // Analyst consensus for Peers, refreshed by the server once a day.
  useEffect(() => {
    if (!loaded) return;
    let live = true;
    cloudCall("analysts")
      .then((d) => live && d.analysts && setLiveAnalysts(d.analysts))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [loaded]);
  // Previous trading day's close, used as the default share price.
  useEffect(() => {
    if (!loaded) return;
    let live = true;
    cloudCall("quote")
      .then((d) => live && d.quote && setMarketQuote(d.quote))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [loaded]);
  const changed = useCallback(
    (cases) => {
      const document = backup(cases);
      setPublications((all) => {
        if (!all || all === "error") return all;
        const ids = new Set(cases.map((c) => c.id));
        return Object.keys(all).every((id) => ids.has(id))
          ? all
          : Object.fromEntries(
              Object.entries(all).filter(([id]) => ids.has(id)),
            );
      });
      current.current = document;
      if (JSON.stringify(document) === lastSaved.current) return;
      writeStorage(
        recoveryKey(uid),
        JSON.stringify({ document, pending: true }),
      );
      setStatus("Saving to your account…");
      queue.current?.enqueue(document);
    },
    [uid],
  );
  useEffect(() => {
    function leave(e) {
      if (queue.current?.dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, []);
  function openPanel(which) {
    panelTrigger.current = document.activeElement;
    setPanel(which);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => panelHeading.current?.focus());
  }
  function go(next, entry = null) {
    setPanel("");
    setView(next);
    setViewing(entry);
    window.scrollTo(0, 0);
  }
  function closePanel() {
    setPanel("");
    requestAnimationFrame(() => panelTrigger.current?.focus());
  }
  if (loadError)
    return (
      <Card title="Could not open your scenarios">
        <p role="alert">{loadError}</p>
        <button onClick={() => location.reload()}>Try again</button>
        <button onClick={() => supabase.auth.signOut()}>Sign out</button>
      </Card>
    );
  if (!loaded) return <Card title="Opening your scenarios…" />;
  const username = loaded.username || "";
  const saved = status === "Saved to your account";
  const accountBar = (
    <>
      <div className="account-bar">
        <h1 className="bar-title">Neuronetics Financial Model</h1>
        <div className="account-actions">
          <button className="link-button" onClick={() => openPanel("account")}>
            Account
          </button>
          <button
            className="link-button"
            disabled={!saved}
            title={saved ? undefined : "Waiting for your changes to save"}
            onClick={() => supabase.auth.signOut()}
          >
            Sign out
          </button>
        </div>
      </div>
      {saveError && (
        <div className="cloud-alert" role="alert">
          <strong>Your latest edits are not saved.</strong>
          <p>{saveError.message}</p>
          <button onClick={() => download(current.current)}>
            Download unsaved edits
          </button>
          {!saveError.conflict && (
            <button onClick={() => queue.current.retry()}>Retry save</button>
          )}
          <button
            onClick={() => {
              download(current.current);
              location.reload();
            }}
          >
            Download edits and reload saved copy
          </button>
        </div>
      )}
      {recovery && (
        <div className="cloud-alert">
          <strong>Unsaved edits from an earlier visit are available.</strong>
          <p>
            Your saved scenarios are shown below. Download the recovery file,
            then use Restore backup to add those cases.
          </p>
          <button onClick={() => download(recovery)}>
            Download recovery file
          </button>
          <button onClick={() => setRecovery(null)}>
            Keep saved copy on screen
          </button>
        </div>
      )}
      {moveOffer && (
        <MovePrompt
          local={moveOffer}
          account={loaded.cases}
          onMove={() => {
            download(
              backup(loaded.cases),
              `neuronetics-account-backup-${today()}.json`,
            );
            writeStorage(movedKey(uid), "moved");
            current.current = backup(moveOffer);
            setLoaded({ ...loaded, cases: moveOffer });
            setAppKey((k) => k + 1);
            setMoveOffer(null);
          }}
          onDismiss={() => {
            writeStorage(movedKey(uid), "kept");
            setMoveOffer(null);
          }}
        />
      )}
    </>
  );
  // Account and Invites are pages of their own; Back returns to where you were.
  if (panel)
    return (
      <>
        {accountBar}
        <main className="settings-page" id="main">
          <button
            type="button"
            className="back-link"
            onClick={() =>
              panel === "invites" ? setPanel("account") : closePanel()
            }
          >
            ←{" "}
            {panel === "invites"
              ? "Back to your account"
              : view === "mine"
                ? "Back to my model"
                : "Back to Community targets"}
          </button>
          {panel === "account" ? (
            <AccountPanel
              username={username}
              email={session.user.email || ""}
              headingRef={panelHeading}
              canSignOut={saved}
              onInvites={
                loaded.role === "owner" ? () => openPanel("invites") : undefined
              }
            />
          ) : (
            <InvitesPanel headingRef={panelHeading} self={username} />
          )}
        </main>
      </>
    );
  if (view === "community")
    return (
      <>
        {accountBar}
        <CommunityPage
          onView={(entry) => go("viewing", entry)}
          onOpenMine={() => go("mine")}
        />
      </>
    );
  if (view === "viewing" && viewing)
    return (
      <App
        key={`view-${viewing.id}`}
        readOnly
        initialCases={[viewing.snapshot]}
        accountBar={
          <>
            {accountBar}
            <ViewingBanner entry={viewing} onBack={() => go("community")} />
          </>
        }
      />
    );
  const known = !!publications && publications !== "error";
  const retryPublications = () => {
    setPublications(null);
    setPubAttempt((n) => n + 1);
  };
  return (
    <>
      <App
        key={appKey}
        initialCases={current.current?.cases || loaded.cases}
        initialActive={activeCase}
        onActiveCaseChange={setActiveCase}
        onCasesChange={changed}
        cloudStatus={status}
        accountBar={accountBar}
        onOpenCommunity={() => {
          // Community targets are for members who have shared a model. If the
          // check can't be made here, the server decides.
          const known = publications && publications !== "error";
          if (known && !Object.values(publications).some((p) => p.visible))
            setShareGate(true);
          else go("community");
        }}
        marketQuote={marketQuote}
        liveAnalysts={liveAnalysts}
        publishControl={(c) => (
          <SharePanel
            key={`${c.id}-${known}`}
            c={c}
            known={known}
            failed={publications === "error"}
            publication={publications?.[c.id]}
            username={username}
            saved={saved}
            onRetry={retryPublications}
            onChange={(p) =>
              setPublications((all) => {
                const next = { ...all };
                if (p) next[c.id] = p;
                else delete next[c.id];
                return next;
              })
            }
          />
        )}
      />
      {shareGate && (
        <ShareFirstDialog
          onClose={() => setShareGate(false)}
          onShare={() => {
            setShareGate(false);
            // Scroll once the pop-up has closed, so nothing interrupts it.
            setTimeout(
              () =>
                document
                  .getElementById("share")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" }),
              50,
            );
          }}
        />
      )}
    </>
  );
}

export function CloudApp() {
  const params = new URLSearchParams(location.search),
    joinCode = params.get("join");
  const [session, setSession] = useState(undefined),
    [screen, setScreen] = useState(resetLinkError ? "forgot" : "signin"),
    [settingPassword, setSettingPassword] = useState(resetLanding);
  useEffect(() => {
    if (!supabase) return;
    let live = true;
    supabase.auth.getSession().then(({ data }) => {
      if (live) setSession(data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setSettingPassword(true);
      if (event === "SIGNED_OUT") setSettingPassword(false);
      setSession(s);
    });
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, []);
  if (!cloudConfigured) {
    if (location.hostname === "localhost" || location.hostname === "127.0.0.1")
      return <App />;
    return (
      <Card title="Setup is in progress">
        <p>This workspace is not ready to accept sign-ins yet.</p>
      </Card>
    );
  }
  if (session === undefined) return <Card title="Opening workspace…" />;
  // A reset link signs the person in only so they can choose a new password.
  if (settingPassword && session)
    return (
      <NewPassword
        email={session.user.email || ""}
        onDone={() => {
          clearUrl();
          setSettingPassword(false);
        }}
      />
    );
  if (joinCode && session)
    return (
      <Card title="You’re already signed in">
        <p>
          This invite link is for someone new. Sign out first if you meant to
          create a different account.
        </p>
        <button
          className="primary"
          onClick={() => {
            clearUrl();
            location.reload();
          }}
        >
          Open my scenarios
        </button>
      </Card>
    );
  if (joinCode)
    return isInviteCode(joinCode) ? (
      <Join code={joinCode} />
    ) : (
      <Card title="Invite link not recognised">
        <p>Check you copied the whole link, or ask for a new one.</p>
      </Card>
    );
  if (!session)
    return screen === "forgot" ? (
      <ForgotPassword
        linkError={resetLinkError}
        onBack={() => setScreen("signin")}
      />
    ) : (
      <SignIn onForgot={() => setScreen("forgot")} />
    );
  return <CloudWorkspace key={session.user.id} session={session} />;
}
