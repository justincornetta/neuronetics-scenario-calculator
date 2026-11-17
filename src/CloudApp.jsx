import React, { useCallback, useEffect, useRef, useState } from "react";
import { App } from "./App.jsx";
import { cloudCall, cloudConfigured, supabase } from "./cloud.js";
import { parseBackup } from "./model.js";
import { createSaveQueue } from "./save-queue.js";
const recoveryKey = (id) => `neuronetics-cloud-recovery-${id}`;
const backup = (cases) => ({ version: 1, cases });
function download(document, name = "neuronetics-recovery.json") {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(document, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
function Login({ invite, inviteType, onAccepted }) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
    } catch {
      setMessage(
        "Could not sign in. Check your email and password, or ask the owner for a new access link.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function accept() {
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: invite,
        type: inviteType === "recovery" ? "recovery" : "invite",
      });
      if (error) throw error;
      onAccepted();
    } catch {
      setMessage(
        "This invitation has expired or was already used. Ask the owner for a fresh link.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card
      title={invite ? "Your invitation is ready" : "Your scenarios, saved."}
    >
      <p>
        {invite
          ? "Accept this private invitation, then choose a password for your account."
          : "Sign in to reopen your private scenarios on any device."}
      </p>
      {invite ? (
        <button className="primary" disabled={busy} onClick={accept}>
          {busy ? "Opening…" : "Accept invitation"}
        </button>
      ) : (
        <form onSubmit={submit}>
          <label>
            Email
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      )}
      {message && <p role="alert">{message}</p>}
      <p className="table-note">
        Invite-only access. To join or reset your password, ask the owner for a
        private access link. Shared scenario links can be viewed without an
        account.
      </p>
    </Card>
  );
}
function SetPassword({ done }) {
  const [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Card title="Choose your password">
      <p>
        Your account is ready. Use at least 12 characters so you can return
        without an invitation link.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (password !== confirm) {
            setMessage("The passwords do not match.");
            return;
          }
          setBusy(true);
          const { error } = await supabase.auth.updateUser({ password });
          setBusy(false);
          if (error) setMessage(error.message);
          else {
            history.replaceState({}, "", location.pathname);
            done();
          }
        }}
      >
        <label>
          New password
          <input
            type="password"
            autoComplete="new-password"
            minLength={12}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            autoComplete="new-password"
            minLength={12}
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </label>
        <button className="primary" disabled={busy}>
          Save password and open scenarios
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
    </Card>
  );
}
function ShareView({ token }) {
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    cloudCall("shared", { token })
      .then((d) => {
        if (d.modelVersion !== 1)
          throw Error("This snapshot needs a newer calculator version.");
        parseBackup(JSON.stringify(backup([d.snapshot])));
        if (live) setData(d);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [token]);
  if (error)
    return (
      <Card title="Share unavailable">
        <p role="alert">{error}</p>
        <a href="/">Open your workspace</a>
      </Card>
    );
  if (!data) return <Card title="Opening shared scenario…" />;
  return (
    <App
      initialCases={[data.snapshot]}
      readOnly
      accountBar={
        <div className="account-bar">
          <div>
            <strong>Read-only · {data.snapshot.name}</strong>
            <span>
              Snapshot from {new Date(data.createdAt).toLocaleString()}. Inputs
              are fixed; click any result to see its calculation.
            </span>
          </div>
          <a href="/">Open your workspace</a>
        </div>
      }
    />
  );
}
function CloudWorkspace({ session }) {
  const [loaded, setLoaded] = useState(null),
    [loadError, setLoadError] = useState(""),
    [status, setStatus] = useState("Loading cloud scenarios…"),
    [saveError, setSaveError] = useState(null),
    [panel, setPanel] = useState(""),
    [shares, setShares] = useState([]),
    [members, setMembers] = useState([]),
    [email, setEmail] = useState(""),
    [link, setLink] = useState(""),
    [inviteRecipient, setInviteRecipient] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [recovery, setRecovery] = useState(null);
  const queue = useRef(null),
    current = useRef(null),
    lastSaved = useRef(""),
    panelHeading = useRef(null),
    panelTrigger = useRef(null);
  useEffect(() => {
    let live = true;
    cloudCall("load")
      .then((data) => {
        const cases = parseBackup(JSON.stringify(data.document));
        if (!live) return;
        let local = null;
        try {
          const raw = localStorage.getItem(recoveryKey(session.user.id));
          if (raw) {
            const parsed = JSON.parse(raw);
            if (
              parsed.pending &&
              JSON.stringify(parsed.document) !== JSON.stringify(data.document)
            )
              local = parsed.document;
          }
        } catch {
          /* Cloud copy is still available. */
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
                  : "Not saved to cloud",
            );
            setSaveError(error || null);
          },
          onSaved: (document) => {
            lastSaved.current = JSON.stringify(document);
            try {
              localStorage.setItem(
                recoveryKey(session.user.id),
                JSON.stringify({
                  document: current.current,
                  pending:
                    JSON.stringify(current.current) !== lastSaved.current,
                }),
              );
            } catch {
              /* Download export remains available. */
            }
          },
        });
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
  }, [session.user.id]);
  const changed = useCallback(
    (cases) => {
      const document = backup(cases);
      current.current = document;
      if (JSON.stringify(document) === lastSaved.current) return;
      try {
        localStorage.setItem(
          recoveryKey(session.user.id),
          JSON.stringify({ document, pending: true }),
        );
      } catch {
        /* Cloud remains the primary save. */
      }
      setStatus("Saving to your account…");
      queue.current?.enqueue(document);
    },
    [session.user.id],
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
  async function run(fn) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  function focusPanel() {
    panelTrigger.current = document.activeElement;
    requestAnimationFrame(() => {
      panelHeading.current?.focus();
      panelHeading.current?.scrollIntoView({ block: "start" });
    });
  }
  function closePanel() {
    setPanel("");
    setLink("");
    setInviteRecipient("");
    requestAnimationFrame(() => {
      panelTrigger.current?.focus();
      panelTrigger.current?.scrollIntoView({ block: "center" });
    });
  }
  async function openPanel(which) {
    if (busy) return;
    focusPanel();
    setPanel(which);
    setLink("");
    await run(async () => {
      if (which === "shares") setShares((await cloudCall("shares")).shares);
      if (which === "members") setMembers((await cloudCall("members")).members);
    });
  }
  async function share(c) {
    if (busy) return;
    focusPanel();
    setPanel("shares");
    setLink("");
    await run(async () => {
      await queue.current.flush();
      if (queue.current.dirty)
        throw Error(
          "Wait for your scenarios to save before creating a share link.",
        );
      const result = await cloudCall("share", {
        caseId: c.id,
        revision: queue.current.revision,
      });
      setLink(`${location.origin}/?share=${result.token}`);
      setShares((await cloudCall("shares")).shares);
      setMessage(
        "Anyone with this link can view this fixed snapshot. Future edits stay private.",
      );
    });
  }
  if (loadError)
    return (
      <Card title="Could not open your cloud scenarios">
        <p role="alert">{loadError}</p>
        <button onClick={() => location.reload()}>Try again</button>
        <button onClick={() => supabase.auth.signOut()}>Sign out</button>
      </Card>
    );
  if (!loaded) return <Card title="Opening your scenarios…" />;
  const accountBar = (
    <>
      <div className="account-bar">
        <div>
          <strong>My scenarios</strong>
          <span>{session.user.email} · Private until you share a snapshot</span>
        </div>
        <div className="account-actions">
          <button disabled={busy} onClick={() => openPanel("shares")}>
            Shared links
          </button>
          {loaded.role === "owner" && (
            <button disabled={busy} onClick={() => openPanel("members")}>
              Invitations
            </button>
          )}
          <button
            disabled={busy || status !== "Saved to your account"}
            onClick={() => supabase.auth.signOut()}
          >
            Sign out
          </button>
        </div>
      </div>
      {saveError && (
        <div className="cloud-alert" role="alert">
          <strong>Your latest edits are not saved to the cloud.</strong>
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
            Download edits and reload cloud copy
          </button>
        </div>
      )}
      {recovery && (
        <div className="cloud-alert">
          <strong>Unsaved edits from an earlier visit are available.</strong>
          <p>
            Your cloud scenarios are shown below. Download the recovery file,
            then use Import to add those cases without replacing your cloud
            copy.
          </p>
          <button onClick={() => download(recovery)}>
            Download recovery file
          </button>
          <button onClick={() => setRecovery(null)}>
            Keep cloud copy on screen
          </button>
        </div>
      )}
      {panel && (
        <section
          className="account-panel"
          aria-label={panel === "members" ? "Invitations" : "Shared links"}
        >
          <div className="panel-heading">
            <h2 ref={panelHeading} tabIndex={-1}>
              {panel === "members" ? "Invite people" : "Read-only shared links"}
            </h2>
            <button disabled={busy} onClick={closePanel}>
              Close
            </button>
          </div>
          {panel === "members" ? (
            <>
              <p>
                Invite someone by email, then copy and send their private access
                link yourself. They choose a password. Existing members receive
                a password-reset link. Links expire after one hour.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(async () => {
                    const recipient = email.trim().toLowerCase();
                    const result = await cloudCall("invite", {
                      email: recipient,
                    });
                    setInviteRecipient(recipient);
                    setLink(
                      `${location.origin}/?invite=${result.tokenHash}&type=${result.type}`,
                    );
                    setMessage(
                      `Private access link created for ${recipient}. Share it only with that person.`,
                    );
                    setMembers((await cloudCall("members")).members);
                  });
                }}
              >
                <label>
                  Invite email
                  <input
                    type="email"
                    required
                    value={email}
                    disabled={busy}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setLink("");
                      setInviteRecipient("");
                      setMessage("");
                    }}
                  />
                </label>
                <button className="primary" disabled={busy}>
                  Create private invitation
                </button>
              </form>
              <ul className="account-list">
                {members.map((m) => (
                  <li key={m.user_id}>
                    <span>
                      {m.email}
                      <small>
                        {m.role === "owner"
                          ? "Owner"
                          : m.active
                            ? "Invited member"
                            : "Access removed"}
                      </small>
                    </span>
                    {m.role !== "owner" && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            await cloudCall("access", {
                              userId: m.user_id,
                              active: !m.active,
                            });
                            setMembers((await cloudCall("members")).members);
                          })
                        }
                      >
                        {m.active ? "Remove access" : "Restore access"}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p>
                Use “Share read-only” beside a scenario’s name to create a fixed
                snapshot. A link shows only that scenario. Revoking a link stops
                future access; downloaded copies cannot be recalled.
              </p>
              <ul className="account-list">
                {shares.map((s) => (
                  <li key={s.id}>
                    <span>
                      {s.name}
                      <small>
                        {new Date(s.createdAt).toLocaleString()} ·{" "}
                        {s.revoked ? "Revoked" : "Active"}
                      </small>
                    </span>
                    {!s.revoked && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            await cloudCall("revoke", { id: s.id });
                            setLink("");
                            setShares((await cloudCall("shares")).shares);
                          })
                        }
                      >
                        Revoke link
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {!shares.length && <p>No scenarios have been shared.</p>}
            </>
          )}
          {busy && <p role="status">Working…</p>}
          {message && <p role="status">{message}</p>}
          {link && (
            <div className="share-link">
              <label>
                {panel === "members"
                  ? `Private invitation link for ${inviteRecipient}`
                  : "Read-only scenario link"}
                <input
                  readOnly
                  value={link}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <button
                onClick={() =>
                  run(async () => {
                    await navigator.clipboard.writeText(link);
                    setMessage("Link copied.");
                  })
                }
              >
                Copy link
              </button>
            </div>
          )}
        </section>
      )}
    </>
  );
  return (
    <App
      initialCases={loaded.cases}
      onCasesChange={changed}
      cloudStatus={status}
      accountBar={accountBar}
      onShare={share}
      cloudBusy={busy}
    />
  );
}
export function CloudApp() {
  const params = new URLSearchParams(location.search),
    share = params.get("share"),
    invite = params.get("invite"),
    inviteType = params.get("type");
  const [session, setSession] = useState(undefined),
    [needsPassword, setNeedsPassword] = useState(!!invite),
    [accepted, setAccepted] = useState(false);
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
  if (share) return <ShareView token={share} />;
  if (session === undefined) return <Card title="Opening workspace…" />;
  if (!session || (invite && !accepted))
    return (
      <Login
        invite={invite}
        inviteType={inviteType}
        onAccepted={() => {
          setAccepted(true);
          setNeedsPassword(true);
        }}
      />
    );
  if (needsPassword)
    return <SetPassword done={() => setNeedsPassword(false)} />;
  return <CloudWorkspace key={session.user.id} session={session} />;
}
