import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { parseBackup, newCase } from '../../../src/model.js';
import {
  INVITE_DAYS, emailProblem, isInviteCode, normalizeEmail, normalizeUsername, passwordProblem, usernameProblem,
} from '../../../src/accounts.js';
import { previousClose, quoteUrl } from '../../../src/quote.js';
import { ANALYST_MODULES, ANALYST_TICKERS, parseAnalystSummary } from '../../../src/analyst.js';
import { ANONYMOUS, canonical, normalizePublishSettings, publishProblem, refreshPublished, sharedView } from '../../../src/community.js';
import {
  NOTIFY_COOLDOWN_MS, NOTIFY_FROM, appUrls, chunk, communityNotifyRecipients, communityPublishEmail,
  publicPublishNote, shownPublisherName,
} from '../../../src/notify.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store', 'Content-Type': 'application/json', 'Referrer-Policy': 'no-referrer' };
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: cors });
const hash = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, '0')).join('');
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32))).map((b) => b.toString(16).padStart(2, '0')).join('');
function check(result: any) { if (result.error) throw new Error(result.error.message); return result.data; }

// First Community publish of a case → short Resend emails to opted-in members.
// Never blocks or fails the publish save. Updates of an already-shared case do
// not email; republishing the same case within 24 hours is skipped.
async function notifyCommunityPublish(opts: {
  publisherId: string;
  username: string | null;
  caseId: string;
  publicationId: string;
  caseName: string;
  settings: ReturnType<typeof normalizePublishSettings>;
}) {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) {
    console.error('community publish email skipped: RESEND_API_KEY is not set');
    return;
  }
  const since = new Date(Date.now() - NOTIFY_COOLDOWN_MS).toISOString();
  const recent = check(await db.from('community_publish_notices').select('id').eq('owner_id', opts.publisherId).eq('case_id', opts.caseId).gt('sent_at', since).limit(1));
  if (recent.length) return;

  const members = check(await db.from('app_members').select('user_id,email,active,notify_community_publish').eq('active', true));
  const recipients = communityNotifyRecipients(members, opts.publisherId);
  if (!recipients.length) return;

  // Record before calling Resend so a retry storm cannot mail-bomb members.
  check(await db.from('community_publish_notices').insert({
    owner_id: opts.publisherId,
    case_id: opts.caseId,
    publication_id: opts.publicationId,
  }));

  const { communityUrl, accountUrl } = appUrls(Deno.env.get('APP_ORIGIN'));
  const copy = communityPublishEmail({
    shownAs: shownPublisherName(opts.settings, opts.username),
    caseName: opts.caseName,
    tag: opts.settings.tag,
    notes: publicPublishNote(opts.settings),
    communityUrl,
    accountUrl,
  });
  const payloads = recipients.map((r) => ({
    from: NOTIFY_FROM,
    to: [r.email],
    subject: copy.subject,
    html: copy.html,
    text: copy.text,
    headers: { 'List-Unsubscribe': `<${accountUrl}>` },
  }));

  for (const [index, batch] of chunk(payloads).entries()) {
    try {
      const res = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': `batch-community-publish/${opts.publicationId}/${index}`,
        },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        const detail = await res.text();
        console.error('community publish email batch failed', res.status, detail.slice(0, 500));
      }
    } catch (error) {
      console.error('community publish email batch error', error instanceof Error ? error.message : 'Unknown error');
    }
  }
}
// Yahoo's estimates and targets need a session cookie and a crumb token; both
// are free and unauthenticated. One request per ticker, once a day.
const UA = { 'User-Agent': 'Mozilla/5.0' };
async function fetchAnalysts() {
  const consent = await fetch('https://fc.yahoo.com', { headers: UA, redirect: 'manual', signal: AbortSignal.timeout(8000) });
  const cookie = consent.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  await consent.body?.cancel();
  if (!cookie) throw new Error('no Yahoo cookie');
  const crumbRes = await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', { headers: { ...UA, cookie }, signal: AbortSignal.timeout(8000) });
  const crumb = (await crumbRes.text()).trim();
  if (!crumbRes.ok || !crumb || crumb.length > 40) throw new Error('no Yahoo crumb');
  const companies: Record<string, unknown> = {};
  for (const [id, ticker] of Object.entries(ANALYST_TICKERS)) {
    const res = await fetch(`https://query2.finance.yahoo.com/v10/finance/quoteSummary/${ticker}?modules=${ANALYST_MODULES}&crumb=${encodeURIComponent(crumb)}`, { headers: { ...UA, cookie }, signal: AbortSignal.timeout(8000) });
    const parsed = res.ok ? parseAnalystSummary(await res.json()) : null;
    if (parsed) companies[id] = parsed;
  }
  if (!Object.keys(companies).length) throw new Error('no analyst data');
  return { fetchedAt: new Date().toISOString(), source: 'Yahoo Finance', companies };
}
const SHARE_FIRST = 'Share at least one of your models with the community to see other members’ targets.';
const INVITE_GONE = 'This invite link has expired, been used or been cancelled. Ask for a new one.';
const USERNAME_TAKEN = { error: 'That username is taken. Try another.', field: 'username' };
const EMAIL_TAKEN = { error: 'An account already uses that email. Sign in instead, or use “Forgot your password?”.', field: 'email' };

// Open sign-up (Nov 25): anyone can create an account with an email and a
// password, and is signed in straight away (no confirmation email, by Justin's
// choice). There is no username: when sharing, the member types the name to
// show (or shares anonymously). A global cap slows down bulk sign-ups.
const SIGNUPS_PER_HOUR = 30;
async function signup(body: any) {
  const email = normalizeEmail(body.email);
  const emailIssue = emailProblem(email);
  if (emailIssue) return reply({ error: emailIssue, field: 'email' }, 400);
  const problem = passwordProblem(body.password);
  if (problem) return reply({ error: problem }, 400);
  const recent = await db.from('app_members').select('user_id', { count: 'exact', head: true }).gt('created_at', new Date(Date.now() - 36e5).toISOString());
  check(recent);
  if ((recent.count || 0) >= SIGNUPS_PER_HOUR) return reply({ error: 'A lot of accounts were created in the last hour. Try again later.' }, 429);
  if (check(await db.from('app_members').select('user_id').eq('email', email).maybeSingle())) return reply(EMAIL_TAKEN, 409);
  const { data, error } = await db.auth.admin.createUser({ email, password: body.password, email_confirm: true });
  if (error || !data.user) return reply(EMAIL_TAKEN, 409);
  const inserted = await db.from('app_members').insert({ user_id: data.user.id, email, role: 'member' });
  if (inserted.error) {
    await db.auth.admin.deleteUser(data.user.id);
    return reply(EMAIL_TAKEN, 409);
  }
  return reply({ email });
}

// Joining needs a valid single-use invite code; the account is created with the
// email already confirmed, because the invite link is the proof of invitation.
async function join(body: any) {
  if (!isInviteCode(body.code)) return reply({ error: INVITE_GONE }, 404);
  const email = normalizeEmail(body.email);
  const username = normalizeUsername(body.username);
  const emailIssue = emailProblem(email);
  if (emailIssue) return reply({ error: emailIssue, field: 'email' }, 400);
  const nameIssue = usernameProblem(username);
  if (nameIssue) return reply({ error: nameIssue, field: 'username' }, 400);
  const problem = passwordProblem(body.password);
  if (problem) return reply({ error: problem }, 400);
  const invite = check(await db.from('invites').select('id,claim_user_id,expires_at,used_at,revoked').eq('code_hash', await hash(body.code)).maybeSingle());
  if (!invite || invite.revoked || invite.used_at || new Date(invite.expires_at) <= new Date()) return reply({ error: INVITE_GONE }, 404);
  const sameName = check(await db.from('app_members').select('user_id').eq('username', username).maybeSingle());
  if (sameName && sameName.user_id !== invite.claim_user_id) return reply(USERNAME_TAKEN, 409);
  const sameEmail = check(await db.from('app_members').select('user_id').eq('email', email).maybeSingle());
  if (sameEmail && sameEmail.user_id !== invite.claim_user_id) return reply(EMAIL_TAKEN, 409);
  // Claim the invite before creating anything, so one code makes one account.
  const claimed = check(await db.from('invites').update({ used_at: new Date().toISOString() }).eq('id', invite.id).is('used_at', null).eq('revoked', false).select('id'));
  if (!claimed.length) return reply({ error: INVITE_GONE }, 404);
  const release = () => db.from('invites').update({ used_at: null }).eq('id', invite.id);
  let userId: string;
  if (invite.claim_user_id) {
    // Existing account: keep its user ID and saved scenarios.
    const member = check(await db.from('app_members').select('active').eq('user_id', invite.claim_user_id).maybeSingle());
    if (!member?.active) { await release(); return reply({ error: INVITE_GONE }, 404); }
    const { error } = await db.auth.admin.updateUserById(invite.claim_user_id, { email, password: body.password, email_confirm: true });
    if (error) { await release(); return reply(EMAIL_TAKEN, 409); }
    const updated = await db.from('app_members').update({ username, email }).eq('user_id', invite.claim_user_id);
    if (updated.error) { await release(); return reply(USERNAME_TAKEN, 409); }
    userId = invite.claim_user_id;
  } else {
    const { data, error } = await db.auth.admin.createUser({ email, password: body.password, email_confirm: true });
    if (error || !data.user) { await release(); return reply(EMAIL_TAKEN, 409); }
    userId = data.user.id;
    const inserted = await db.from('app_members').insert({ user_id: userId, username, email, role: 'member' });
    if (inserted.error) { await db.auth.admin.deleteUser(userId); await release(); return reply(USERNAME_TAKEN, 409); }
  }
  check(await db.from('invites').update({ used_by: userId }).eq('id', invite.id));
  return reply({ email, username });
}

const PUB_COLUMNS = 'case_id,visible,alias,tag,notes,hide_name,hide_notes,hide_numbers,published_at,updated_at';
const ownPublication = (r: any) => ({ caseId: r.case_id, visible: r.visible, alias: r.alias || '', tag: r.tag || '', notes: r.notes || '', hideName: !!r.hide_name, hideNotes: !!r.hide_notes, hideNumbers: !!r.hide_numbers, publishedAt: r.published_at, updatedAt: r.updated_at });

const caseHashes = async (cases: any[]) => Object.fromEntries(await Promise.all(cases.map(async (c) => [c.id, await hash(canonical(c))])));

// Published cases are live: Community reads them from the owner's workspace.
// After a save, record which ones changed (for "updated") and drop deleted
// ones. The revision guard stops a slower, older save from undoing a newer one.
async function syncPublished(uid: string, cases: any[], revision: number) {
  const rows = check(await db.from('scenario_publications').select('case_id,content_hash').eq('owner_id', uid));
  if (!rows.length) return;
  const { changed, removed } = refreshPublished(rows.map((r: any) => ({ caseId: r.case_id, hash: r.content_hash })), await caseHashes(cases));
  const now = new Date().toISOString();
  for (const c of changed) check(await db.from('scenario_publications').update({ content_hash: c.hash, updated_at: now, workspace_revision: revision }).eq('owner_id', uid).eq('case_id', c.caseId).lt('workspace_revision', revision));
  if (removed.length) check(await db.from('scenario_publications').delete().eq('owner_id', uid).in('case_id', removed).lt('workspace_revision', revision));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const text = await req.text(); if (text.length > 2000000) return reply({ error: 'Request is too large' }, 413);
    const body = JSON.parse(text); const action = body.action;
    // The only unauthenticated operations are signing up and joining with an
    // older single-use invite code. Password resets go through Supabase Auth's
    // own email flow.
    if (action === 'join') return await join(body);
    if (action === 'signup') return await signup(body);

    const bearer = req.headers.get('Authorization')?.replace(/^Bearer /i, '');
    if (!bearer) return reply({ error: 'Please sign in.' }, 401);
    const { data: { user }, error: authError } = await db.auth.getUser(bearer);
    if (authError || !user) return reply({ error: 'Please sign in again.' }, 401);
    const member = check(await db.from('app_members').select('role,active,username,notify_community_publish').eq('user_id', user.id).maybeSingle());
    if (!member?.active) return reply({ error: 'This account has not been invited or its access has been removed.' }, 403);
    const uid = user.id;
    if (action === 'load') {
      let row = check(await db.from('scenario_workspaces').select('document,revision,updated_at').eq('owner_id', uid).maybeSingle());
      if (!row) {
        const result = await db.from('scenario_workspaces').insert({ owner_id: uid, document: { version: 1, cases: [newCase()] } }).select('document,revision,updated_at').single();
        if (result.error?.code === '23505') row = check(await db.from('scenario_workspaces').select('document,revision,updated_at').eq('owner_id', uid).single()); else row = check(result);
      }
      return reply({ ...row, role: member.role, username: member.username, notifyCommunityPublish: member.notify_community_publish !== false });
    }
    if (action === 'notifyPreference') {
      if (typeof body.notifyCommunityPublish !== 'boolean') return reply({ error: 'Choose whether to receive Community emails.' }, 400);
      check(await db.from('app_members').update({ notify_community_publish: body.notifyCommunityPublish }).eq('user_id', uid));
      return reply({ notifyCommunityPublish: body.notifyCommunityPublish });
    }
    if (action === 'save') {
      const cases = parseBackup(JSON.stringify(body.document));
      if (!Number.isInteger(body.revision) || body.revision < 1) return reply({ error: 'Invalid revision' }, 400);
      const row = check(await db.from('scenario_workspaces').update({ document: { version: 1, cases }, revision: body.revision + 1, updated_at: new Date().toISOString() }).eq('owner_id', uid).eq('revision', body.revision).select('revision,updated_at').maybeSingle());
      if (!row) return reply({ error: 'Another tab or device saved a newer version. Download your current edits before reloading the saved copy.', conflict: true }, 409);
      // The save itself succeeded; a failed refresh is retried on the next save.
      try { await syncPublished(uid, cases, row.revision); } catch (error) { console.error('publication refresh failed', error instanceof Error ? error.message : 'Unknown error'); }
      return reply(row);
    }
    // Previous trading day's close for the default share price. Cached in
    // app_settings and refreshed at most every three hours; if Yahoo fails,
    // the last cached close (or none) is returned and members can type one.
    if (action === 'quote') {
      const cached = check(await db.from('app_settings').select('value').eq('key', 'previous_close').maybeSingle())?.value;
      if (cached && Date.now() - Date.parse(cached.fetchedAt) < 3 * 3600e3) return reply({ quote: { price: cached.price, date: cached.date } });
      try {
        const res = await fetch(quoteUrl(), { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) });
        const q = res.ok ? previousClose(await res.json()) : null;
        if (q) {
          check(await db.from('app_settings').upsert({ key: 'previous_close', value: { ...q, fetchedAt: new Date().toISOString() } }));
          return reply({ quote: q });
        }
      } catch (error) { console.error('quote fetch failed', error instanceof Error ? error.message : 'Unknown error'); }
      return reply({ quote: cached ? { price: cached.price, date: cached.date } : null });
    }
    // Analyst consensus for Peers. Cached in app_settings for 20 hours; if
    // Yahoo fails, the last saved copy (or none) is returned.
    if (action === 'analysts') {
      const cached = check(await db.from('app_settings').select('value').eq('key', 'analyst_consensus').maybeSingle())?.value;
      if (cached && Date.now() - Date.parse(cached.fetchedAt) < 20 * 3600e3) return reply({ analysts: cached });
      try {
        const fresh = await fetchAnalysts();
        check(await db.from('app_settings').upsert({ key: 'analyst_consensus', value: fresh }));
        return reply({ analysts: fresh });
      } catch (error) { console.error('analyst fetch failed', error instanceof Error ? error.message : 'Unknown error'); }
      return reply({ analysts: cached || null });
    }
    if (action === 'publications') {
      const rows = check(await db.from('scenario_publications').select(PUB_COLUMNS).eq('owner_id', uid));
      const saved = check(await db.from('scenario_workspaces').select('document').eq('owner_id', uid).maybeSingle());
      const ids = new Set((saved?.document.cases || []).map((c: any) => c.id));
      return reply({ publications: rows.filter((r: any) => ids.has(r.case_id)).map(ownPublication) });
    }
    if (action === 'publish') {
      const settings = normalizePublishSettings(body.settings);
      const others = check(await db.from('app_members').select('username').neq('user_id', uid));
      const problem = publishProblem(settings, others.map((m: any) => m.username).filter(Boolean));
      if (problem) return reply(problem, 400);
      // Members who signed up without a username share under a name they type
      // (or anonymously).
      if (!member.username && settings.visible && !settings.hideName && !settings.alias) return reply({ error: 'Enter a name to show on this case.', field: 'alias' }, 400);
      // Publish what is saved, not what the browser sends.
      const saved = check(await db.from('scenario_workspaces').select('document,revision').eq('owner_id', uid).single());
      const snapshot = saved.document.cases.find((c: any) => c.id === body.caseId);
      if (!snapshot) return reply({ error: 'Save this case first, then publish it.' }, 409);
      const contentHash = await hash(canonical(snapshot));
      const existing = check(await db.from('scenario_publications').select('id,content_hash,visible').eq('owner_id', uid).eq('case_id', body.caseId).maybeSingle());
      const now = new Date().toISOString();
      const fields: any = { owner_id: uid, case_id: body.caseId, visible: settings.visible, alias: settings.alias || null, tag: settings.tag || null, notes: settings.notes || null, hide_name: settings.hideName, hide_notes: settings.hideNotes, hide_numbers: settings.hideNumbers, content_hash: contentHash, workspace_revision: saved.revision };
      if (!existing) fields.published_at = now;
      if (!existing || existing.content_hash !== contentHash) fields.updated_at = now;
      const row = check(await db.from('scenario_publications').upsert(fields, { onConflict: 'owner_id,case_id' }).select('id,' + PUB_COLUMNS).single());
      // First time this case is shown in Community (new row, or was hidden).
      // Emails run after the save reply path: failures never undo the publish.
      const newlyVisible = settings.visible && (!existing || !existing.visible);
      if (newlyVisible) {
        const mail = notifyCommunityPublish({
          publisherId: uid,
          username: member.username || null,
          caseId: body.caseId,
          publicationId: row.id,
          caseName: snapshot.name || 'Untitled model',
          settings,
        }).catch((error) => {
          console.error('community publish email failed', error instanceof Error ? error.message : 'Unknown error');
        });
        // Keep the isolate alive long enough to finish Resend when the host supports it.
        try {
          const runtime = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
          runtime?.waitUntil?.(mail);
        } catch {
          /* optional */
        }
      }
      return reply({ publication: ownPublication(row) });
    }
    if (action === 'unpublish') {
      check(await db.from('scenario_publications').delete().eq('owner_id', uid).eq('case_id', String(body.caseId || '')));
      return reply({ ok: true });
    }
    if (action === 'community') {
      // Community is for members who share: at least one of their cases must
      // be shown in Community (any hide options count).
      const mineShown = check(await db.from('scenario_publications').select('case_id').eq('owner_id', uid).eq('visible', true));
      const myCases = check(await db.from('scenario_workspaces').select('document').eq('owner_id', uid).maybeSingle());
      const myIds = new Set((myCases?.document.cases || []).map((c: any) => c.id));
      if (!mineShown.some((r: any) => myIds.has(r.case_id))) return reply({ error: SHARE_FIRST, needsShare: true }, 403);
      const people = check(await db.from('app_members').select('user_id,username').eq('active', true));
      const nameOf = Object.fromEntries(people.map((m: any) => [m.user_id, m.username]));
      const rows = check(await db.from('scenario_publications').select('id,owner_id,case_id,alias,tag,notes,hide_name,hide_notes,hide_numbers,published_at,updated_at').eq('visible', true).in('owner_id', Object.keys(nameOf)).order('updated_at', { ascending: false }).limit(500));
      // Read each case from its owner's saved workspace: always current, and a
      // deleted case is simply not there.
      const owners = [...new Set(rows.map((r: any) => r.owner_id))];
      const spaces = owners.length ? check(await db.from('scenario_workspaces').select('owner_id,document').in('owner_id', owners)) : [];
      const caseOf = new Map<string, any>(spaces.flatMap((w: any) => w.document.cases.map((c: any) => [`${w.owner_id}|${c.id}`, c])));
      const live = rows.filter((r: any) => caseOf.has(`${r.owner_id}|${r.case_id}`));
      const entries = await Promise.all(live.map(async (r: any) => {
        const snapshot = caseOf.get(`${r.owner_id}|${r.case_id}`);
        const shownAs = r.hide_name ? ANONYMOUS : r.alias || nameOf[r.owner_id] || 'Member';
        // An opaque key per person and shown name, so an alias is never linked
        // to a username. Each anonymous case gets its own key, so anonymous
        // cases can't be tied to each other or to the member.
        const person = (await hash(r.hide_name ? `anonymous|${r.id}` : `${r.owner_id}|${shownAs}`)).slice(0, 16);
        const mine = r.owner_id === uid;
        // Hidden notes and numbers are removed here, before anything is sent.
        const view = sharedView(snapshot, { hideName: r.hide_name, hideNotes: r.hide_notes, hideNumbers: r.hide_numbers });
        return { id: r.id, person, shownAs, mine, ...(mine ? { caseId: r.case_id } : {}), name: snapshot.name, tag: r.tag || '', notes: r.notes || '', publishedAt: r.published_at, updatedAt: r.updated_at, ...view };
      }));
      return reply({ entries });
    }

    if (member.role !== 'owner') return reply({ error: 'Only the owner can manage invites.' }, 403);
    if (action === 'members') return reply({ members: check(await db.from('app_members').select('user_id,username,email,role,active,created_at').order('created_at')) });
    if (action === 'invites') {
      const rows = check(await db.from('invites').select('id,label,created_at,expires_at,used_at,used_by,revoked,claim_user_id').eq('created_by', uid).order('created_at', { ascending: false }).limit(50));
      const ids = rows.map((r: any) => r.used_by).filter(Boolean);
      const names = ids.length ? check(await db.from('app_members').select('user_id,username').in('user_id', ids)) : [];
      const nameOf = Object.fromEntries(names.map((m: any) => [m.user_id, m.username]));
      return reply({ invites: rows.filter((r: any) => !r.claim_user_id).map((r: any) => ({ id: r.id, label: r.label, createdAt: r.created_at, expiresAt: r.expires_at, usedAt: r.used_at, usedBy: nameOf[r.used_by] || null, revoked: r.revoked })) });
    }
    if (action === 'invite') {
      const label = String(body.label || '').trim().slice(0, 60);
      const open = await db.from('invites').select('id', { count: 'exact', head: true }).eq('created_by', uid).is('used_at', null).eq('revoked', false).gt('expires_at', new Date().toISOString());
      check(open); if ((open.count || 0) >= 50) return reply({ error: 'Cancel some unused invites before creating more (50 open invites maximum).' }, 400);
      const code = token();
      const row = check(await db.from('invites').insert({ code_hash: await hash(code), created_by: uid, label: label || null, expires_at: new Date(Date.now() + INVITE_DAYS * 86400000).toISOString() }).select('id,expires_at').single());
      return reply({ id: row.id, code, expiresAt: row.expires_at });
    }
    if (action === 'revokeInvite') {
      check(await db.from('invites').update({ revoked: true }).eq('id', body.id).eq('created_by', uid).is('used_at', null)); return reply({ ok: true });
    }
    if (action === 'access') {
      if (body.userId === uid) return reply({ error: 'You cannot remove your own owner access.' }, 400);
      if (typeof body.active !== 'boolean') return reply({ error: 'Invalid access setting' }, 400);
      check(await db.from('app_members').update({ active: body.active }).eq('user_id', body.userId).eq('role', 'member')); return reply({ ok: true });
    }
    return reply({ error: 'Unknown action' }, 400);
  } catch (error) { console.error('scenario-api operation failed', error instanceof Error ? error.message : 'Unknown error'); return reply({ error: 'The request could not be completed. Please retry; your saved scenarios are unchanged.' }, 400); }
});
