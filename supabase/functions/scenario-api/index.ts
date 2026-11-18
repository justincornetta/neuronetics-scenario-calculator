import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { parseBackup, newCase } from '../../../src/model.js';
import {
  INVITE_DAYS, RECOVERY_LOCK_MINUTES, RECOVERY_MAX_ATTEMPTS, isInviteCode, newRecoveryCode,
  normalizeRecoveryCode, normalizeUsername, passwordProblem, usernameEmail, usernameProblem,
} from '../../../src/accounts.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store', 'Content-Type': 'application/json', 'Referrer-Policy': 'no-referrer' };
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: cors });
const hash = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, '0')).join('');
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32))).map((b) => b.toString(16).padStart(2, '0')).join('');
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function check(result: any) { if (result.error) throw new Error(result.error.message); return result.data; }
const NO_MATCH = 'That username and recovery code don’t match. Check both and try again.';
const INVITE_GONE = 'This invite link has expired, been used or been cancelled. Ask for a new one.';

async function storeRecoveryCode(userId: string) {
  const code = newRecoveryCode();
  check(await db.from('account_recovery').upsert({ user_id: userId, code_hash: await hash(normalizeRecoveryCode(code)!), created_at: new Date().toISOString(), failed_attempts: 0, locked_until: null }));
  return code;
}

async function join(body: any) {
  if (!isInviteCode(body.code)) return reply({ error: INVITE_GONE }, 404);
  const username = normalizeUsername(body.username);
  const problem = usernameProblem(username) || passwordProblem(body.password);
  if (problem) return reply({ error: problem }, 400);
  const invite = check(await db.from('invites').select('id,claim_user_id,expires_at,used_at,revoked').eq('code_hash', await hash(body.code)).maybeSingle());
  if (!invite || invite.revoked || invite.used_at || new Date(invite.expires_at) <= new Date()) return reply({ error: INVITE_GONE }, 404);
  if (check(await db.from('app_members').select('user_id').eq('username', username).maybeSingle())) return reply({ error: 'That username is taken. Try another.', field: 'username' }, 409);
  // Claim the invite before creating anything, so one code makes one account.
  const claimed = check(await db.from('invites').update({ used_at: new Date().toISOString() }).eq('id', invite.id).is('used_at', null).eq('revoked', false).select('id'));
  if (!claimed.length) return reply({ error: INVITE_GONE }, 404);
  const release = () => db.from('invites').update({ used_at: null }).eq('id', invite.id);
  let userId: string;
  if (invite.claim_user_id) {
    // Existing account (created before usernames): keep its user ID and data.
    const member = check(await db.from('app_members').select('active,username').eq('user_id', invite.claim_user_id).maybeSingle());
    if (!member?.active || member.username) { await release(); return reply({ error: INVITE_GONE }, 404); }
    const { error } = await db.auth.admin.updateUserById(invite.claim_user_id, { email: usernameEmail(username), password: body.password, email_confirm: true });
    if (error) { await release(); throw error; }
    const updated = await db.from('app_members').update({ username, email: null }).eq('user_id', invite.claim_user_id);
    if (updated.error) { await release(); return reply({ error: 'That username is taken. Try another.', field: 'username' }, 409); }
    userId = invite.claim_user_id;
  } else {
    const { data, error } = await db.auth.admin.createUser({ email: usernameEmail(username), password: body.password, email_confirm: true });
    if (error || !data.user) { await release(); return reply({ error: 'That username is taken. Try another.', field: 'username' }, 409); }
    userId = data.user.id;
    const inserted = await db.from('app_members').insert({ user_id: userId, username, role: 'member' });
    if (inserted.error) { await db.auth.admin.deleteUser(userId); await release(); return reply({ error: 'That username is taken. Try another.', field: 'username' }, 409); }
  }
  check(await db.from('invites').update({ used_by: userId }).eq('id', invite.id));
  return reply({ username, recoveryCode: await storeRecoveryCode(userId) });
}

async function recover(body: any) {
  const username = normalizeUsername(body.username);
  const code = normalizeRecoveryCode(body.code);
  const problem = passwordProblem(body.password);
  if (problem) return reply({ error: problem }, 400);
  if (usernameProblem(username) || !code) return reply({ error: NO_MATCH }, 400);
  const member = check(await db.from('app_members').select('user_id,active').eq('username', username).maybeSingle());
  const row = member?.active ? check(await db.from('account_recovery').select('code_hash,failed_attempts,locked_until').eq('user_id', member.user_id).maybeSingle()) : null;
  if (!row) return reply({ error: NO_MATCH }, 400);
  if (row.locked_until && new Date(row.locked_until) > new Date()) {
    const minutes = Math.ceil((new Date(row.locked_until).getTime() - Date.now()) / 60000);
    return reply({ error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.` }, 429);
  }
  if (!same(await hash(code), row.code_hash)) {
    const attempts = row.failed_attempts + 1;
    const locked = attempts >= RECOVERY_MAX_ATTEMPTS;
    check(await db.from('account_recovery').update(locked ? { failed_attempts: 0, locked_until: new Date(Date.now() + RECOVERY_LOCK_MINUTES * 60000).toISOString() } : { failed_attempts: attempts }).eq('user_id', member.user_id));
    return reply({ error: locked ? `Too many attempts. Try again in ${RECOVERY_LOCK_MINUTES} minutes.` : NO_MATCH }, locked ? 429 : 400);
  }
  const { error } = await db.auth.admin.updateUserById(member.user_id, { password: body.password });
  if (error) throw error;
  // The used code stops working: a fresh one replaces it.
  return reply({ username, recoveryCode: await storeRecoveryCode(member.user_id) });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const text = await req.text(); if (text.length > 2000000) return reply({ error: 'Request is too large' }, 413);
    const body = JSON.parse(text); const action = body.action;
    // Only two operations are unauthenticated: joining with a single-use invite
    // code and resetting a password with a recovery code.
    if (action === 'join') return await join(body);
    if (action === 'recover') return await recover(body);

    const bearer = req.headers.get('Authorization')?.replace(/^Bearer /i, '');
    if (!bearer) return reply({ error: 'Please sign in.' }, 401);
    const { data: { user }, error: authError } = await db.auth.getUser(bearer);
    if (authError || !user) return reply({ error: 'Please sign in again.' }, 401);
    const member = check(await db.from('app_members').select('role,active,username').eq('user_id', user.id).maybeSingle());
    if (!member?.active) return reply({ error: 'This account has not been invited or its access has been removed.' }, 403);
    const uid = user.id;
    if (action === 'load') {
      let row = check(await db.from('scenario_workspaces').select('document,revision,updated_at').eq('owner_id', uid).maybeSingle());
      if (!row) {
        const result = await db.from('scenario_workspaces').insert({ owner_id: uid, document: { version: 1, cases: [newCase()] } }).select('document,revision,updated_at').single();
        if (result.error?.code === '23505') row = check(await db.from('scenario_workspaces').select('document,revision,updated_at').eq('owner_id', uid).single()); else row = check(result);
      }
      return reply({ ...row, role: member.role, username: member.username });
    }
    if (action === 'save') {
      const cases = parseBackup(JSON.stringify(body.document));
      if (!Number.isInteger(body.revision) || body.revision < 1) return reply({ error: 'Invalid revision' }, 400);
      const row = check(await db.from('scenario_workspaces').update({ document: { version: 1, cases }, revision: body.revision + 1, updated_at: new Date().toISOString() }).eq('owner_id', uid).eq('revision', body.revision).select('revision,updated_at').maybeSingle());
      if (!row) return reply({ error: 'Another tab or device saved a newer version. Download your current edits before reloading the saved copy.', conflict: true }, 409);
      return reply(row);
    }
    if (action === 'newRecoveryCode') return reply({ recoveryCode: await storeRecoveryCode(uid) });

    if (member.role !== 'owner') return reply({ error: 'Only the owner can manage invites.' }, 403);
    if (action === 'members') return reply({ members: check(await db.from('app_members').select('user_id,username,role,active,created_at').order('created_at')) });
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
