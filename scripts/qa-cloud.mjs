// Local-only UI fixture. Never deployed; real backend checks are required before release.
// Fake Supabase Auth + scenario-api on 4180, app on 4181. State resets on restart.
//   Owner:   owner@example.com / "fixture-pass" (username owner_qa)
//   Invite:  http://127.0.0.1:4181/?join=bbbb…(64 × b)
//   Members: maria_k@example.com and sam@example.com / "fixture-pass", each with
//            published cases so the Community table has rows.
//   Reset:   "Forgot your password?" records a fake email; open
//            http://127.0.0.1:4180/fixture/reset-link?email=<address> to get its link.
import http from "node:http";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { newCase } from "../src/model.js";
import { accountLink, modelLink, newModelEmail } from "../src/notify.js";
import { ANONYMOUS, canonical, normalizePublishSettings, publishProblem, refreshPublished, sharedView } from "../src/community.js";
import { createHash } from "node:crypto";
import {
  INVITE_DAYS,
  emailProblem,
  normalizeEmail,
  normalizeUsername,
  passwordProblem,
  usernameProblem,
} from "../src/accounts.js";

const enc = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const accounts = new Map(); // user id -> account
const invites = [];
const resetMail = new Map(); // email -> account id of the last reset request
const announced = new Set(), outbox = [];
const publications = []; // { id, ownerId, caseId, visible, alias, tag, notes, hash, publishedAt, updatedAt }
const hashOf = (c) => createHash("sha256").update(canonical(c)).digest("hex");
const caseIn = (a, id) => a.workspace.document.cases.find((c) => c.id === id);
function addAccount(email, username, password, role = "member") {
  const id = crypto.randomUUID();
  accounts.set(id, {
    id,
    email,
    username,
    password,
    role,
    active: true,
    created_at: new Date().toISOString(),
    workspace: { document: { version: 1, cases: [newCase("QA base case")] }, revision: 1, updated_at: new Date().toISOString() },
  });
  return id;
}
const ownerId = addAccount("owner@example.com", "owner_qa", "fixture-pass", "owner");
// Two members with published cases, so the Community table has something to show.
function tweak(c, name, ns, gb, multiple) {
  c.name = name;
  for (const y of ["2027", "2028"]) {
    c.forecast[y].ns.revenueGrowth = ns;
    c.forecast[y].gb.revenueGrowth = gb;
  }
  c.valuation.multiple = multiple;
  return c;
}
function seedPublished(id, c, settings, daysAgo) {
  const a = accounts.get(id);
  a.workspace.document.cases.push(c);
  const at = new Date(Date.now() - daysAgo * 864e5).toISOString();
  publications.push({ id: crypto.randomUUID(), ownerId: id, caseId: c.id, visible: true, alias: "", tag: "", notes: "", hideName: false, hideNotes: false, hideNumbers: false, ...settings, hash: hashOf(c), publishedAt: at, updatedAt: at });
}
const mariaId = addAccount("maria_k@example.com", "maria_k", "fixture-pass");
seedPublished(mariaId, tweak(newCase(), "TMS adoption keeps climbing", 18, 9, 24), { tag: "bull", notes: "Assumes NeuroStar utilisation recovers in 2027 as the adolescent label and SPRAVATO pairing drive new systems." }, 1);
seedPublished(mariaId, tweak(newCase(), "Steady state", 8, 6, 18), { tag: "base" }, 3);
const samId = addAccount("sam@example.com", "sam_p", "fixture-pass");
seedPublished(samId, tweak(newCase(), "Clinic margins stall", 2, 1, 12), { tag: "bear", alias: "Clinic watcher", notes: "Greenbrook SG&A stays sticky; no operating leverage before 2028." }, 2);
seedPublished(samId, tweak(newCase(), "Quiet upside", 12, 7, 20), { hideName: true, hideNumbers: true }, 4);

invites.push({ id: crypto.randomUUID(), code: "b".repeat(64), label: "QA invite", createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + INVITE_DAYS * 864e5).toISOString(), usedAt: null, usedBy: null, revoked: false, createdBy: ownerId });

const userOf = (a) => ({ id: a.id, email: a.email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {} });
function session(a) {
  const now = Math.floor(Date.now() / 1000);
  const jwt = `${enc({ alg: "HS256", typ: "JWT" })}.${enc({ sub: a.id, email: userOf(a).email, aud: "authenticated", role: "authenticated", exp: now + 3600, iat: now, iss: "http://127.0.0.1:4180/auth/v1" })}.fixture`;
  return { access_token: jwt, refresh_token: `refresh-${a.id}`, expires_in: 3600, expires_at: now + 3600, token_type: "bearer", user: userOf(a) };
}
function caller(req) {
  const token = req.headers.authorization?.replace(/^Bearer /i, "");
  if (!token || token.split(".").length !== 3) return null;
  try {
    return accounts.get(JSON.parse(Buffer.from(token.split(".")[1], "base64url")).sub) || null;
  } catch {
    return null;
  }
}
const byName = (u) => [...accounts.values()].find((a) => a.username === normalizeUsername(u));
const byEmail = (e) => [...accounts.values()].find((a) => a.email === normalizeEmail(e));

function api(b, me) {
  if (b.action === "join") {
    const inv = invites.find((i) => i.code === b.code);
    if (!inv || inv.revoked || inv.usedAt || new Date(inv.expiresAt) <= new Date()) return [404, { error: "This invite link has expired, been used or been cancelled. Ask for a new one." }];
    const emailIssue = emailProblem(b.email);
    if (emailIssue) return [400, { error: emailIssue, field: "email" }];
    const nameIssue = usernameProblem(b.username);
    if (nameIssue) return [400, { error: nameIssue, field: "username" }];
    const problem = passwordProblem(b.password);
    if (problem) return [400, { error: problem }];
    if (byName(b.username)) return [409, { error: "That username is taken. Try another.", field: "username" }];
    if (byEmail(b.email)) return [409, { error: "An account already uses that email. Sign in instead, or use “Forgot your password?”.", field: "email" }];
    const id = addAccount(normalizeEmail(b.email), normalizeUsername(b.username), b.password);
    Object.assign(inv, { usedAt: new Date().toISOString(), usedBy: accounts.get(id).username });
    return [200, { email: accounts.get(id).email, username: accounts.get(id).username }];
  }
  if (b.action === "signup") {
    const emailIssue = emailProblem(b.email);
    if (emailIssue) return [400, { error: emailIssue, field: "email" }];
    const problem = passwordProblem(b.password);
    if (problem) return [400, { error: problem }];
    if (byEmail(b.email)) return [409, { error: "An account already uses that email. Sign in instead, or use “Forgot your password?”.", field: "email" }];
    const id = addAccount(normalizeEmail(b.email), null, b.password);
    return [200, { email: accounts.get(id).email }];
  }
  if (!me) return [401, { error: "Please sign in." }];
  if (!me.active) return [403, { error: "This account has not been invited or its access has been removed." }];
  if (b.action === "load") return [200, { ...me.workspace, role: me.role, username: me.username, notifyNewModels: me.notifyNewModels !== false }];
  if (b.action === "emailSettings") {
    if (typeof b.newModels !== "boolean") return [400, { error: "Invalid email setting" }];
    me.notifyNewModels = b.newModels;
    return [200, { notifyNewModels: b.newModels }];
  }
  if (b.action === "save") {
    if (b.revision !== me.workspace.revision) return [409, { error: "Another tab or device saved a newer version. Download your current edits before reloading the saved copy.", conflict: true }];
    me.workspace = { document: b.document, revision: b.revision + 1, updated_at: new Date().toISOString() };
    const mine = publications.filter((p) => p.ownerId === me.id);
    const { changed, removed } = refreshPublished(mine, Object.fromEntries(b.document.cases.map((c) => [c.id, hashOf(c)])));
    for (const ch of changed) Object.assign(mine.find((p) => p.caseId === ch.caseId), { hash: ch.hash, updatedAt: me.workspace.updated_at });
    for (const id of removed) publications.splice(publications.findIndex((p) => p.ownerId === me.id && p.caseId === id), 1);
    return [200, { revision: me.workspace.revision, updated_at: me.workspace.updated_at }];
  }
  const own = (p) => ({ caseId: p.caseId, visible: p.visible, alias: p.alias, tag: p.tag, notes: p.notes, hideName: p.hideName, hideNotes: p.hideNotes, hideNumbers: p.hideNumbers, publishedAt: p.publishedAt, updatedAt: p.updatedAt });
  if (b.action === "quote") return [200, { quote: { price: 1.31, date: "2026-11-20" } }];
  if (b.action === "analysts")
    return [200, { analysts: {
      fetchedAt: new Date().toISOString(),
      source: "Yahoo Finance (fixture)",
      companies: {
        stim: { price: 1.31, target: { mean: 6, median: 6, low: 5, high: 7, n: 4 },
          years: { 2026: { revenue: { avg: 162.24, low: 162, high: 162.5, n: 5 }, eps: { avg: -0.29, low: -0.29, high: -0.29, n: 1 } },
                   2027: { revenue: { avg: 177, low: 175.7, high: 178.6, n: 5 }, eps: { avg: -0.17, low: -0.17, high: -0.17, n: 1 } } },
          firms: [
            { firm: "B. Riley Securities", rating: "Buy", target: 6, prior: 5, action: "Raises", date: "2026-11-06" },
            { firm: "BTIG", rating: "Buy", target: 6, prior: 6, action: "Maintains", date: "2026-09-10" },
            { firm: "Canaccord Genuity", rating: "Buy", target: 3, prior: 7, action: "Lowers", date: "2026-03-19" },
            { firm: "Citizens Capital Markets", rating: "Market Outperform", target: 7, prior: 3, action: "Raises", date: "2025-03-05" },
          ] },
        bway: { price: 8.48, target: { mean: 19.27, median: 19, low: 18.8, high: 20, n: 3 },
          years: { 2027: { revenue: { avg: 85.83, low: 80.27, high: 89.27, n: 3 }, eps: { avg: 0.5, low: 0.37, high: 0.75, n: 3 } } },
          firms: [{ firm: "HC Wainwright & Co.", rating: "Buy", target: 19, prior: 19, action: "Maintains", date: "2026-10-19" }] },
        lfst: { price: 13.82, target: { mean: 16.8, median: 17, low: 12, high: 20, n: 10 },
          years: { 2027: { revenue: { avg: 1984.93, low: 1942.06, high: 2014.01, n: 10 }, eps: { avg: 0.449, low: 0.38, high: 0.51, n: 5 } } },
          firms: [{ firm: "JP Morgan", rating: "Neutral", target: 15, prior: 13, action: "Raises", date: "2026-11-12" }] },
      },
    } }];
  if (b.action === "publications" && process.env.FIXTURE_FAIL_PUBLICATIONS) return [500, { error: "Fixture: publications unavailable" }];
  if (b.action === "publications") return [200, { publications: publications.filter((p) => p.ownerId === me.id && caseIn(me, p.caseId)).map(own) }];
  if (b.action === "publish") {
    const settings = normalizePublishSettings(b.settings);
    const problem = publishProblem(settings, [...accounts.values()].filter((a) => a.id !== me.id).map((a) => a.username));
    if (problem) return [400, problem];
    if (!me.username && settings.visible && !settings.hideName && !settings.alias) return [400, { error: "Enter a name to show on this case.", field: "alias" }];
    const snapshot = me.workspace.document.cases.find((c) => c.id === b.caseId);
    if (!snapshot) return [409, { error: "Save this case first, then publish it." }];
    const now = new Date().toISOString();
    let p = publications.find((x) => x.ownerId === me.id && x.caseId === b.caseId);
    if (!p) publications.push((p = { id: crypto.randomUUID(), ownerId: me.id, caseId: b.caseId, publishedAt: now, updatedAt: now, hash: hashOf(snapshot) }));
    else if (p.hash !== hashOf(snapshot)) Object.assign(p, { hash: hashOf(snapshot), updatedAt: now });
    Object.assign(p, settings);
    // A real project emails other members through Resend; the fixture keeps
    // them in an outbox (GET /fixture/outbox).
    if (p.visible && !announced.has(`${me.id}|${p.caseId}`)) {
      announced.add(`${me.id}|${p.caseId}`);
      const message = newModelEmail({ shownAs: p.hideName ? null : p.alias || me.username, caseName: snapshot.name, tag: p.tag, note: p.notes, link: modelLink(p.id, "http://127.0.0.1:4181"), settingsLink: accountLink("http://127.0.0.1:4181") });
      for (const a of accounts.values()) if (a.id !== me.id && a.active && a.notifyNewModels !== false) outbox.push({ to: a.email, ...message });
    }
    return [200, { publication: own(p) }];
  }
  if (b.action === "unpublish") {
    const i = publications.findIndex((p) => p.ownerId === me.id && p.caseId === b.caseId);
    if (i >= 0) publications.splice(i, 1);
    return [200, { ok: true }];
  }
  if (b.action === "community" && !publications.some((p) => p.ownerId === me.id && p.visible && caseIn(me, p.caseId)))
    return [403, { error: "Share at least one of your models with the community to see other members’ targets.", needsShare: true }];
  if (b.action === "community")
    return [200, {
      entries: publications
        .filter((p) => p.visible && accounts.get(p.ownerId)?.active && caseIn(accounts.get(p.ownerId), p.caseId))
        .map((p) => {
          const snapshot = caseIn(accounts.get(p.ownerId), p.caseId);
          const shownAs = p.hideName ? ANONYMOUS : p.alias || accounts.get(p.ownerId).username;
          const mine = p.ownerId === me.id;
          const person = createHash("sha256").update(p.hideName ? `anonymous|${p.id}` : `${p.ownerId}|${shownAs}`).digest("hex").slice(0, 16);
          return { id: p.id, person, shownAs, mine, ...(mine ? { caseId: p.caseId } : {}), name: snapshot.name, tag: p.tag, notes: p.notes, publishedAt: p.publishedAt, updatedAt: p.updatedAt, ...sharedView(snapshot, p) };
        }),
    }];
  if (me.role !== "owner") return [403, { error: "Only the owner can manage invites." }];
  if (b.action === "members") return [200, { members: [...accounts.values()].map((a) => ({ user_id: a.id, username: a.username, email: a.email, role: a.role, active: a.active, created_at: a.created_at })) }];
  if (b.action === "invites") return [200, { invites: invites.filter((i) => i.createdBy === me.id).map(({ code: _code, createdBy: _by, ...i }) => i).reverse() }];
  if (b.action === "invite") {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) => x.toString(16).padStart(2, "0")).join("");
    const inv = { id: crypto.randomUUID(), code, label: String(b.label || "").trim().slice(0, 60) || null, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + INVITE_DAYS * 864e5).toISOString(), usedAt: null, usedBy: null, revoked: false, createdBy: me.id };
    invites.push(inv);
    return [200, { id: inv.id, code, expiresAt: inv.expiresAt }];
  }
  if (b.action === "revokeInvite") {
    const inv = invites.find((i) => i.id === b.id && !i.usedAt);
    if (inv) inv.revoked = true;
    return [200, { ok: true }];
  }
  if (b.action === "access") {
    const a = accounts.get(b.userId);
    if (a && a.role === "member") a.active = b.active;
    return [200, { ok: true }];
  }
  return [400, { error: "Fixture action not supported" }];
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin === "http://localhost:4181" ? req.headers.origin : "http://127.0.0.1:4181");
  res.setHeader("Access-Control-Allow-Headers", "authorization,apikey,content-type,x-client-info,x-supabase-api-version");
  res.setHeader("Access-Control-Allow-Methods", "POST,GET,PUT,OPTIONS");
  res.setHeader("Content-Type", "application/json");
  if (req.method === "OPTIONS") return res.end();
  let body = "";
  for await (const chunk of req) body += chunk;
  const b = body ? JSON.parse(body) : {};
  let status = 200,
    data = {};
  if (req.url.startsWith("/auth/v1/token?grant_type=password")) {
    const a = byEmail(b.email);
    if (a && a.password === b.password) data = session(a);
    else [status, data] = [400, { error: "invalid_grant", error_description: "Invalid login credentials", code: "invalid_credentials" }];
  } else if (req.url.startsWith("/auth/v1/token?grant_type=refresh_token")) {
    const a = accounts.get(String(b.refresh_token || "").replace(/^refresh-/, ""));
    if (a) data = session(a);
    else [status, data] = [400, { error: "invalid_grant" }];
  } else if (req.url.startsWith("/auth/v1/user")) {
    const me = caller(req);
    if (!me) [status, data] = [401, { error: "unauthorized" }];
    else {
      if (req.method === "PUT" && b.password) me.password = b.password;
      data = userOf(me);
    }
  } else if (req.url.startsWith("/auth/v1/recover")) {
    const a = byEmail(b.email);
    if (a) resetMail.set(a.email, a.id); // a real project emails a link here
    data = {};
  } else if (req.url.startsWith("/fixture/reset-link")) {
    const email = normalizeEmail(new URL(req.url, "http://x").searchParams.get("email"));
    const a = accounts.get(resetMail.get(email));
    if (!a) [status, data] = [404, { error: "No reset requested for that email" }];
    else {
      resetMail.delete(email);
      const s = session(a);
      data = { link: `http://127.0.0.1:4181/#access_token=${s.access_token}&expires_at=${s.expires_at}&expires_in=3600&refresh_token=${s.refresh_token}&token_type=bearer&type=recovery` };
    }
  } else if (req.url.startsWith("/fixture/outbox")) data = outbox;
  else if (req.url.startsWith("/auth/v1/logout")) data = {};
  else if (req.url === "/functions/v1/scenario-api") [status, data] = api(b, caller(req));
  else status = 404;
  res.statusCode = status;
  res.end(JSON.stringify(data));
});
server.listen(4180, "127.0.0.1");
process.env.VITE_ENABLE_CLOUD = "true";
process.env.VITE_SUPABASE_URL = "http://127.0.0.1:4180";
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "fixture-publishable-key";
const vite = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { host: "127.0.0.1", port: 4181, strictPort: true } });
await vite.listen();
console.log("Cloud UI fixture: http://127.0.0.1:4181 (not live cloud)");
