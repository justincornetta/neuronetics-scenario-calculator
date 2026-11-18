import React, { useCallback, useEffect, useRef, useState } from "react";
import { App, STORAGE } from "./App.jsx";
import { cloudCall, cloudConfigured, supabase } from "./cloud.js";
import { parseBackup } from "./model.js";
import { createSaveQueue } from "./save-queue.js";
import {
  INVITE_DAYS,
  PASSWORD_MIN,
  isInviteCode,
  normalizeUsername,
  passwordProblem,
  usernameEmail,
  usernameProblem,
} from "./accounts.js";

const recoveryKey = (id) => `neuronetics-cloud-recovery-${id}`;
const movedKey = (id) => `neuronetics-browser-cases-handled-${id}`;
const backup = (cases) => ({ version: 1, cases });
const today = () => new Date().toISOString().slice(0, 10);

function download(data, name = "neuronetics-recovery.json") {
  const text =
    typeof data === "string" ? data : JSON.stringify(data, null, 2);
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
function signIn(username, password) {
  return supabase.auth.signInWithPassword({
    email: usernameEmail(username),
    password,
  });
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
  const [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const { error } = await signIn(username, password);
    setBusy(false);
    if (error)
      setMessage(
        error.status === 429
          ? "Too many sign-in attempts. Wait a minute and try again."
          : "That username and password don’t match.",
      );
  }
  return (
    <Card title="Your scenarios, saved.">
      <p>Sign in to open your scenarios on any device.</p>
      <form onSubmit={submit}>
        <Field
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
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

function Join({ code, onJoined }) {
  const [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [usernameError, setUsernameError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const nameIssue = usernameProblem(username);
    setUsernameError(nameIssue);
    const issue = nameIssue ? "" : checkPasswords(password, confirm);
    setMessage(issue);
    if (nameIssue || issue) return;
    setBusy(true);
    try {
      const result = await cloudCall("join", { code, username, password });
      // Show the recovery code before the session opens the workspace.
      clearUrl();
      onJoined({ username: result.username, code: result.recoveryCode });
      await signIn(result.username, password);
    } catch (err) {
      if (err.field === "username") setUsernameError(err.message);
      else setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card title="You’re invited">
      <p>
        Choose a username and password. No email needed. Your scenarios stay
        private to you.
      </p>
      <form onSubmit={submit} noValidate>
        <Field
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          hint="3–24 letters, numbers or underscores. This is how you sign in."
          error={usernameError}
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setUsernameError("");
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

function Recover({ onBack, onRecovered }) {
  const [username, setUsername] = useState(""),
    [code, setCode] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const issue = checkPasswords(password, confirm);
    setMessage(issue);
    if (issue) return;
    setBusy(true);
    try {
      const result = await cloudCall("recover", { username, code, password });
      onRecovered({ username: result.username, code: result.recoveryCode });
      await signIn(result.username, password);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card title="Reset your password">
      <p>
        Enter your username and the recovery code you saved when you joined.
        Each code works once; you’ll get a new one straight after.
      </p>
      <form onSubmit={submit} noValidate>
        <Field
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <Field
          label="Recovery code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <PasswordPair
          label="New password"
          password={password}
          confirm={confirm}
          setPassword={setPassword}
          setConfirm={setConfirm}
        />
        <button className="primary" disabled={busy}>
          {busy ? "Resetting…" : "Reset password"}
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
      <p className="account-links">
        <button type="button" className="link-button" onClick={onBack}>
          Back to sign in
        </button>
      </p>
      <p className="table-note">
        Lost your recovery code too? Ask the owner to remove your access and
        send a new invite.
      </p>
    </Card>
  );
}

// Shows a freshly issued recovery code once. The person must confirm they've
// kept it before moving on.
function RecoveryCode({ username, code, onDone, doneLabel = "Continue" }) {
  const [saved, setSaved] = useState(false),
    [copied, setCopied] = useState(false);
  const text = `Neuronetics scenario workspace\nUsername: ${username}\nRecovery code: ${code}\nCreated: ${today()}\n\nUse this code once to reset your password if you forget it.\n`;
  return (
    <div className="recovery-block">
      <p>
        This is the only way to reset your password. Keep it somewhere safe,
        like a password manager. It won’t be shown again.
      </p>
      <output className="recovery-code" aria-label="Recovery code">
        {code}
      </output>
      <div className="recovery-actions">
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copied" : "Copy code"}
        </button>
        <button
          type="button"
          onClick={() =>
            download(text, `neuronetics-recovery-code-${username}.txt`)
          }
        >
          Download as text file
        </button>
      </div>
      <label className="check-row">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
        />
        I’ve saved my recovery code
      </label>
      <button
        type="button"
        className="primary"
        disabled={!saved}
        onClick={onDone}
      >
        {doneLabel}
      </button>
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
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
      {children}
    </section>
  );
}

function AccountPanel({ username, onClose, headingRef, canSignOut }) {
  const [current, setCurrent] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [code, setCode] = useState(null);
  async function changePassword(e) {
    e.preventDefault();
    const issue = checkPasswords(password, confirm);
    setMessage(issue);
    if (issue) return;
    setBusy(true);
    try {
      const check = await signIn(username, current);
      if (check.error) throw Error("Your current password isn’t right.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw Error("Could not change your password. Try again.");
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
  async function newCode() {
    setBusy(true);
    setMessage("");
    try {
      setCode((await cloudCall("newRecoveryCode")).recoveryCode);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <PanelShell title="Your account" onClose={onClose} headingRef={headingRef}>
      <p>
        Signed in as <strong>{username}</strong>.
      </p>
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
          <h3>Recovery code</h3>
          {code ? (
            <RecoveryCode
              username={username}
              code={code}
              doneLabel="Done"
              onDone={() => setCode(null)}
            />
          ) : (
            <>
              <p>
                Lost your code, or think someone saw it? Make a new one. Your
                old code stops working straight away.
              </p>
              <button type="button" disabled={busy} onClick={newCode}>
                Make a new recovery code
              </button>
            </>
          )}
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
        after {INVITE_DAYS} days. The person picks their own username and
        password.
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

function CloudWorkspace({ session, username: knownUsername }) {
  const [loaded, setLoaded] = useState(null),
    [appKey, setAppKey] = useState(0),
    [loadError, setLoadError] = useState(""),
    [status, setStatus] = useState("Loading your scenarios…"),
    [saveError, setSaveError] = useState(null),
    [panel, setPanel] = useState(""),
    [recovery, setRecovery] = useState(null),
    [moveOffer, setMoveOffer] = useState(null);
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
  const changed = useCallback(
    (cases) => {
      const document = backup(cases);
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
    requestAnimationFrame(() => {
      panelHeading.current?.focus();
      panelHeading.current?.scrollIntoView({ block: "start" });
    });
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
  const username = loaded.username || knownUsername || "";
  const saved = status === "Saved to your account";
  const accountBar = (
    <>
      <div className="account-bar">
        <div>
          <strong>{username || "My scenarios"}</strong>
          <span>Private to you · saves automatically</span>
        </div>
        <div className="account-actions">
          {loaded.role === "owner" && (
            <button onClick={() => openPanel("invites")}>Invites</button>
          )}
          <button onClick={() => openPanel("account")}>Account</button>
          <button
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
      {panel === "account" && (
        <AccountPanel
          username={username}
          onClose={closePanel}
          headingRef={panelHeading}
          canSignOut={saved}
        />
      )}
      {panel === "invites" && (
        <InvitesPanel
          onClose={closePanel}
          headingRef={panelHeading}
          self={username}
        />
      )}
    </>
  );
  return (
    <App
      key={appKey}
      initialCases={loaded.cases}
      onCasesChange={changed}
      cloudStatus={status}
      accountBar={accountBar}
    />
  );
}

export function CloudApp() {
  const params = new URLSearchParams(location.search),
    joinCode = params.get("join");
  const [session, setSession] = useState(undefined),
    [screen, setScreen] = useState("signin"),
    [issued, setIssued] = useState(null);
  useEffect(() => {
    if (!supabase) return;
    let live = true;
    supabase.auth.getSession().then(({ data }) => {
      if (live) setSession(data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) =>
      setSession(s),
    );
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
  // A new recovery code is shown before anything else, even once signed in.
  if (issued)
    return (
      <Card
        title={
          issued.reason === "joined"
            ? "Save your recovery code"
            : "Password reset · save your new code"
        }
      >
        <RecoveryCode
          username={issued.username}
          code={issued.code}
          doneLabel="Open my scenarios"
          onDone={() => setIssued(null)}
        />
      </Card>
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
      <Join
        code={joinCode}
        onJoined={(r) => setIssued({ ...r, reason: "joined" })}
      />
    ) : (
      <Card title="Invite link not recognised">
        <p>Check you copied the whole link, or ask for a new one.</p>
      </Card>
    );
  if (!session)
    return screen === "recover" ? (
      <Recover
        onBack={() => setScreen("signin")}
        onRecovered={(r) => {
          setScreen("signin");
          setIssued({ ...r, reason: "recovered" });
        }}
      />
    ) : (
      <SignIn onForgot={() => setScreen("recover")} />
    );
  const knownUsername = normalizeUsername(
    session.user.email?.split("@")[0] || "",
  );
  return (
    <CloudWorkspace
      key={session.user.id}
      session={session}
      username={knownUsername}
    />
  );
}
