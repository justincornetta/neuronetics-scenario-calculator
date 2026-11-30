# Cloud setup

> Nov 25, 2026: sign-up is open. Anyone can create an account from the sign-in page (`scenario-api` action `signup`, capped at 30 new accounts an hour, no confirmation email). Older invite links still open the sign-up form. The invite notes below are kept for history.

## Community publication emails (Resend) — pending Justin's go-ahead

**What it does**
- When a member **first shares a case with Community** (new `scenario_publications` row, or a previously hidden row made visible), `scenario-api` emails other active members who have Community emails on.
- Saving or re-saving settings on a case that is **already** shared does **not** send mail. Autosaves never send mail.
- Unpublish + republish of the same case within **24 hours** is skipped (service-only `community_publish_notices` log), so rapid republish cannot mail-bomb members.
- The email only includes what Community already shows: display name (or “Anonymous member”), case name, optional Base/Bull/Bear label, and the public share note when notes are not hidden. Figures stay on the Community page.
- Link: `/?view=community` on the live origin (Community page, not a private case share). Opt-out link: `/?panel=account`.
- Default: **on** for existing and new members (`app_members.notify_community_publish`). Account → “Email me about new Community models” turns it off or on. The publisher is never emailed about their own share.
- **Recipients include members who have not shared a model yet** (Justin, Nov 30): the email still goes out so they hear about Community activity and are nudged to build one. Opening the Community link may land on the existing in-app “share a model first” gate until they publish something; that gate is unchanged. Do not filter those members out of the mail list.
- Resend failures are logged and never undo the publish. If `RESEND_API_KEY` is missing, publish still works and email is skipped.

**Env / secrets (Justin pastes; never commit)**
| Name | Where | Purpose |
|------|--------|---------|
| `RESEND_API_KEY` | Supabase Edge Function secrets for `scenario-api` | Same Resend “Sending” key class as Auth SMTP (or a dedicated Sending key). |
| `APP_ORIGIN` | Same secrets | Public site origin used in email links, e.g. `https://neuronetics-scenario-calculator.vercel.app` (no trailing slash). |

From address (hard-coded to match Auth SMTP): `Neuronetics Scenarios <no-reply@mail.justincornetta.com>`. Domain `mail.justincornetta.com` is already verified for reset mail.

**Rollout (each step needs Justin's go-ahead)**
1. Fresh private export of the owner workspace to `qa-artifacts/`.
2. Apply `supabase/migrations/20261130220000_community_publish_emails.sql` to `vnrsnssftgatproudqiv`; run advisors (expect the usual “RLS enabled, no policies” notice for `community_publish_notices`).
3. In Supabase → Edge Functions → `scenario-api` secrets: set `RESEND_API_KEY` (paste yourself) and `APP_ORIGIN=https://neuronetics-scenario-calculator.vercel.app`.
4. Bundle and deploy `scenario-api` the same way as Phase 2/3 (`npx esbuild supabase/functions/scenario-api/index.ts --bundle --format=esm --platform=neutral --external:'npm:*'` → `index.js`, entrypoint `index.js`, `verify_jwt:false`). It now also imports `src/notify.js`.
5. Merge the pull request; wait for the Vercel production build (Account opt-out + `?view=community` / `?panel=account` deep links).
6. Live checks with two throwaway members (A publishes, B receives): B gets one email even if B has not shared yet (link may show the share-first gate until B publishes); after B shares, Community opens normally; Account checkbox turns emails off and a second publish from A does not mail B; updating an already-shared case does not mail; Resend dashboard shows batch sends from `no-reply@mail.justincornetta.com`. Delete throwaways after.

**Free-plan note:** Resend Free and Supabase Free are enough for a small invite/open-signup group. Watch Resend’s daily send limit if membership grows; this feature does not buy a paid plan.

## Phase 3 community publishing — backend live November 21, 2026; site change in PR #1

**Status (Nov 21, 2026, ~22:40 UTC, Justin's go-ahead)**
- Backup: the owner workspace is unchanged since `qa-artifacts/pre-phase2-cloud-backup-2026-11-18.json` (revision 1, document md5 `7770e06bdcc483e85def0b2e992c60db`, re-checked before the change).
- Migration `community_publishing` applied. Security advisors: only the expected "RLS enabled, no policies" notice for the new service-only table (plus the existing leaked-password notice).
- `scenario-api` v4 deployed (esbuild bundle, entrypoint `index.js`, `verify_jwt:false`); it answers and refuses unauthenticated calls. The production site still runs the pre-Phase 3 frontend; v4 stays compatible with it.
- PR #1's Vercel preview uses the same Supabase project, so Community can be tested there before merging. Not yet done: the live checks in step 5 below (no throwaway account was created).

**Rollout (each step needs Justin's go-ahead; backend first, because the current site ignores the new table and actions)**
1. Fresh private export of the owner workspace to `qa-artifacts/`.
2. Apply `supabase/migrations/20261121120000_community_publishing.sql` to `vnrsnssftgatproudqiv`; run advisors (expect the usual "RLS enabled, no policies" notice for the service-only table).
3. Bundle and deploy `scenario-api` the same way as Phase 2 (esbuild, entrypoint `index.js`, `verify_jwt:false`). It now imports `src/community.js`.
4. Merge the pull request; wait for the Vercel production build.
5. Live checks with a throwaway member: publish (taken alias refused), community list from both accounts, read-only view, edit → updated copy, hide, unpublish, delete case → unpublished, removed member's cases disappear, REST access to `scenario_publications` denied. Delete the throwaway account, invite and publications.

## Email + password sign-in — LIVE November 18, 2026 (reset emails via Resend)

**Rollout status (Nov 18, 2026, ~22:50 UTC)**
- Backup: owner workspace unchanged since `qa-artifacts/pre-phase2-cloud-backup-2026-11-18.json` (revision 1, document md5 `7770e06bdcc483e85def0b2e992c60db`, re-checked after rollout).
- Migration `email_sign_in` applied (drops `account_recovery`); advisors show only the expected notices.
- `scenario-api` v3 deployed (esbuild bundle, entrypoint `index.js`, `verify_jwt:false`).
- Owner sign-in email restored to his Gmail in `auth.users`, the email identity's `identity_data` (provider_id is the user ID, unchanged) and `app_members`; username `justin_cornetta` and password unchanged.
- Site: commits `ba141d5` and `cb9425e` (Account panel reads the current email via `auth.getUser()`, because sessions issued before the email change carried the old address) pushed and live.
- Live end-to-end with a throwaway account: bad email refused, owner's email and username refused as taken, join with email, single-use invite, wrong password refused, email sign-in, load/save/readback, member refused owner actions, removed actions gone, member reads only own row/email, `account_recovery` gone (404), invites blocked. Throwaway account and invite deleted. Owner session in the browser pane carried over (Saved to your account; Account panel shows Gmail).
- Reset email: requested for the owner; auth log shows `mail.send` (recovery) to his Gmail from `noreply@mail.app.supabase.io`. The built-in mailer refuses non-team addresses (`email_address_invalid` for the throwaway), so **other members cannot get reset emails until steps 1–2 below (Resend + custom SMTP) are done by Justin.** Not verified: clicking a real reset link (needs Justin's inbox).


Replaces username sign-in and recovery codes (see AGENTS.md, Nov 18 email sign-in). Code: `src/accounts.js` (email rules), `scenario-api` `join` takes `{code, email, username, password}`; `recover`/`newRecoveryCode` removed; `members` includes email (owner only). Migration `20261118160000_email_sign_in.sql` drops `account_recovery`. Browser: `src/cloud.js` reads `#type=recovery` / `#error=` before the Supabase client consumes the address; `CloudApp.jsx` shows ForgotPassword and NewPassword screens.

- Resend (Nov 18, ~23:10 UTC): domain `mail.justincornetta.com` added (us-east-1, open/click tracking off) and **verified**; its DKIM TXT, SPF TXT, MX (priority 10) and return-path CNAME were added in Vercel DNS for justincornetta.com, with comments. A misspelled `mail.justinccornetta.com` created by mistake was deleted at Justin's request.

- Custom SMTP (Nov 18, ~23:15 UTC): Justin pasted the Resend API key into Supabase → Authentication → Emails → SMTP Settings (other fields pre-filled by Claude: sender `no-reply@mail.justincornetta.com`, name `Neuronetics Scenarios`, `smtp.resend.com:465`, user `resend`). Confirmed after reload. Test: throwaway account `delivered@resend.dev` (Resend's test inbox) → reset request 200 → Resend shows "Reset your password" from Neuronetics Scenarios <no-reply@mail.justincornetta.com>, **delivered**; the link 303-redirects to the production site with `type=recovery`. Throwaway deleted. Supabase's auth email limit is now 30/hour (adjustable under Rate Limits).
- `scripts/set-supabase-smtp.sh` can redo the SMTP setting from a terminal (hidden prompts for a Supabase personal access token `sbp_…` and the Resend key) if the key is ever rotated.

**Rollout steps (all done Nov 18)**
1. Resend (free plan): create an account, add domain `mail.justincornetta.com`, and add the DNS records Resend lists to justincornetta.com in Vercel → Domains (Claude can add them if Justin pastes the records and approves). Wait for "Verified".
2. Resend → API keys → create a key with "Sending access". In Supabase → Authentication → Emails → SMTP Settings: enable custom SMTP, host `smtp.resend.com`, port `465`, username `resend`, password = the API key, sender `no-reply@mail.justincornetta.com`, sender name `Neuronetics Scenarios`. (Justin pastes the key; never in chat or files.)
3. Fresh private export of the owner workspace to `qa-artifacts/`.
4. Apply `20261118160000_email_sign_in.sql`; run advisors.
5. Restore the owner's sign-in email: set `auth.users.email` (and the email identity's `identity_data.email`) for `c2d4b47d-…` back to his Gmail and `app_members.email` to match; check sign-in works before step 7.
6. Bundle and deploy `scenario-api` (same esbuild command as Phase 2; entrypoint `index.js`, `verify_jwt:false`).
7. Push to main (cloud flag already true) and wait for the Vercel build.
8. Supabase Auth: Site URL and redirect allow-list = production origin (already set); check the Reset Password email template reads plainly.
9. Live checks: throwaway invite → join → sign in → save/readback; reset email to a real inbox → link → new password → old password refused; expired link message; delete the throwaway account and invite; delete the owner's old recovery row is covered by step 4.


## Phase 2 username accounts — November 18, 2026: backend live, site flag pending

**Rollout status (Nov 18, 2026)**
- Backup: `qa-artifacts/pre-phase2-cloud-backup-2026-11-18.json` and `pre-phase2-owner-cases-2026-11-18.json` (gitignored).
- Migration `username_accounts` applied to `vnrsnssftgatproudqiv`. Advisors: only expected notices (service-only tables have RLS with no policies; leaked-password check is a paid feature, left off; two unindexed FKs on the tiny `invites` table).
- `scenario-api` v2 deployed as one esbuild bundle (`npx esbuild supabase/functions/scenario-api/index.ts --bundle --format=esm --platform=neutral --external:'npm:*'` → `index.js`, entrypoint `index.js`, `verify_jwt:false`). The bundle tree-shakes model.js; redeploy the same way after model or account changes.
- Live end-to-end API test with a throwaway account passed (join, reserved/short refusals, single-use invite, sign-in, load/save/conflict/readback, owner-only actions refused, REST blocked on invites/recovery/shares, member reads only own `app_members` row, recovery rotation, password reset). Test account and invite deleted.
- Commit `f59b744` pushed; Vercel production `dpl_8H5ThYnKbbWis1Zgwq5kFL45wkpL` READY with the flag still off (no visible change).
- Owner claim invite created (1-day expiry, claim_user_id = owner). The link was given to Justin in chat only.
- Pending: set Vercel `VITE_ENABLE_CLOUD=true` (production + preview) and redeploy — the Vercel connector refused the env edit, so Justin flips it in the dashboard. Then: Justin claims his username, browser check of the live sign-in page.

Built and tested first against the local fixture (`node scripts/qa-cloud.mjs`, or the `neuronetics-accounts-fixture` preview).

**What changed**
- Sign-in is username + password (8–72 characters, no character rules). Usernames: 3–24 lowercase letters, numbers, underscores; case-insensitive; a few reserved. Supabase Auth still needs an email, so each username maps to hidden `<username>@users.neuronetics-scenarios.invalid` (`src/accounts.js`, shared by browser and function). It never receives mail.
- Joining: the owner creates a single-use invite link (`/?join=<64 hex>`, 7-day expiry, optional private label) in the Invites panel and sends it themselves. The invite is claimed before the account is created; failures release it. Codes are stored only as SHA-256 hashes.
- Recovery code: 20 Crockford base32 characters (`XXXXX-XXXXX-XXXXX-XXXXX`, 100 bits) shown once after joining, after a reset, or from Account → Make a new recovery code. Typing is forgiving (case, spaces, O/0, I/L/1). Reset with username + code + new password; the code is replaced on every use. 5 wrong codes lock that account's recovery for 15 minutes. Errors never reveal whether a username exists.
- Account panel: change password (checks the current password first), new recovery code, sign out. Owner Invites panel: create/copy/cancel invites, see who joined, remove/restore member access.
- First sign-in on a browser that holds browser-only cases offers to move them into the account (downloads a backup of the account's cases first; the browser copy is left untouched; asked once per account per browser).
- Removed: read-only share links (UI and `share`/`shares`/`shared`/`revoke` actions; the migration revokes existing links) and the one-time `bootstrap` action. Phase 3 publishing replaces sharing.
- Database (`supabase/migrations/20261118120000_username_accounts.sql`): `app_members.username` (unique, checked), email now optional; service-only `account_recovery` and `invites` tables (RLS on, no client grants). Tested: migration applies over the Nov 17 schema and keeps the owner row; anon/authenticated cannot read or write recovery or invite rows, or change usernames.

**Live rollout (each step needs Justin's go-ahead; use personal Supabase `link_id` on every call)**
1. Download a fresh private export of the owner's cloud workspace and browser cases (gitignored `qa-artifacts/`).
2. Apply the migration to project `vnrsnssftgatproudqiv`; run security/performance advisors.
3. Deploy `scenario-api` with `src/accounts.js`, `src/model.js`, `src/seed.json` and `src/seedNotes.js` (`model.js` imports) at their relative paths; `verify_jwt:false` (the function checks the session itself for every action except `join`/`recover`).
4. Owner claim link: generate a 64-hex code locally; insert `invites(code_hash=sha256(code), created_by=<owner id>, claim_user_id=<owner id>, label='Owner setup', expires_at=now()+interval '1 day')` via SQL. Send Justin `https://neuronetics-scenario-calculator.vercel.app/?join=<code>`. He chooses his username and password himself; his existing user ID and cloud workspace are kept, and his Gmail address is removed from the account.
5. Set Vercel `VITE_ENABLE_CLOUD=true` (production + preview), redeploy, then verify live: claim, sign-in, move browser cases, autosave/reload on a second session, recovery reset, invite + join with a disposable account, removed-member denial, cross-account isolation. Cancel or remove the test account afterwards.
6. Auth settings stay: public sign-up off, anonymous off, minimum password 8. Email confirmations are irrelevant (accounts are created by the function with `email_confirm: true`).

## Deployment and migration status — November 17, 2026

Before re-enabling cloud mode, redeploy scenario-api with the current src/model.js and retest migration/save/readback. The browser-only cost-method update adds validated costMethods preferences and additional segment drivers; the parked hosted function still has the earlier validator. Existing private cloud data was not modified.

**Current override:** The owner subsequently asked to remove sign-in while testing. The frontend now defaults to the browser-local calculator with Export/Import. VITE_ENABLE_CLOUD=false is set for production/preview; cloud mode requires explicit true. The password handoff is cancelled. Supabase Auth, RLS, secure API and the private Base case remain intact. Fresh private backup: qa-artifacts/pre-local-mode-cloud-backup.json. Default builds do not load the Supabase client; old sessions cannot silently save to cloud. Browser-local cases do not sync across devices. The following records describe the earlier cloud rollout, which is now parked.

The app is deployed at https://neuronetics-scenario-calculator.vercel.app using Vercel Hobby and Supabase Free. No paid upgrade. The owner’s **one Base case is saved in Supabase**, with exact database JSON equality against the fresh local export. Original browser data and local backups remain intact. The owner invitation has been accepted; Justin is at the password setup handoff. Password entry/submission must be done by the user.

- Supabase personal organization `boltpnjnoespqrjlbhoz`, project `vnrsnssftgatproudqiv`, us-east-1. Use personal connector `link_id=link_6afc5a09e3f881918e3922ee6c988ff9` on every call. Do not use IPN.
- Owner `justin.cornetta@gmail.com`, user ID `c2d4b47d-8edd-4d71-b5aa-a915673865fc`, initial workspace revision 1.
- Vercel team `team_e2lB4bG76YNBeC7OeuhVZ9vU`, project `prj_I9P2afqa3bUAFpNte5kPg4q8uy3V`, private GitHub main. Configured deployment `dpl_HTuZDhev2zDhuQwcgi5X2c4KfPP5`, commit `9f2ca66`, READY. Documentation-only pushes rebuild automatically.
- Migration `20261117133815_invite_only_workspaces.sql` applied; `scenario-api` v1 active. Frontend URL/publishable key set for production/preview. Service key remains only in Supabase function runtime.
- Auth: public signup disabled, anonymous signin disabled, email enabled, minimum password length 8, OTP expiry 3600. Site URL/redirect URL exactly match production origin.

## Live verification

API checks passed: invite authentication, one-time bootstrap replay rejection, public signup rejection, nonmember and cross-account isolation, direct database write denial, cloud save/readback, stale-write conflict, immutable public snapshot, owner-only invitations, share revocation and removed-member denial. Browser checks passed on production: sign-in, autosave, reload persistence, read-only inputs with active formula explanations, sign-out and revoked-link handling. The two synthetic test accounts are inactive members and every test share is revoked. Only Justin is active; no live share exposes his scenario.

Health advisors returned no findings. Security's informational `app_settings` RLS/no-policy notice is intentional: this table is service-only and has no client grants ([Supabase explanation](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy)). The new shares index is retained for owner link queries despite its initial unused-index informational notice. Rollout function logs contain no warning/error entries; hosted browser console is clean.

## Implemented behavior

- Supabase Auth email/password sign-in, no public sign-up UI. Invitations are generated by the owner, copied and delivered manually; the app sends no email. Invitation acceptance explicitly consumes a one-time token, then the recipient sets their own password. Existing-member links use password recovery. Keep Auth sign-up disabled on the actual project.
- Each invited account owns one JSON workspace of up to 50 named cases. Cloud writes are serialized and compare the last revision. A stale device receives a conflict instead of overwriting newer changes. Failed writes keep a local recovery copy, show an error and offer download/retry. Never report saved before the server acknowledges it. Local recovery is scoped by user ID.
- A read-only share is an immutable snapshot of one saved case. Tokens are random 256-bit values, hashed in the database. Shared links are deliberately accessible to anyone who has the link; the rest of the workspace is inaccessible. Links can be revoked. A recipient can inspect formulas and export the snapshot; exported copies cannot be recalled.
- Owner-only invitations/access management are enforced in the Edge Function against server-controlled membership rows. Supabase service credentials stay inside the function runtime. The frontend receives only a publishable key. All exposed tables have RLS; only own member/workspace rows are directly readable. All writes use the authenticated function with explicit ownership filters and payload validation.
- No cloud configuration: localhost retains the original browser-only app; a hosted build shows a setup page rather than accidentally presenting an unsecured local workspace as cloud saving.

## Completed provisioning reference — do not rerun bootstrap

These steps document the completed rollout. For future changes inspect current state first; never overwrite the imported owner workspace or recreate the project.

1. Verify connector access to the existing personal Free organization `boltpnjnoespqrjlbhoz`. Do not create another organization. Create `neuronetics-scenarios` in US East only if quoted $0. Never modify IPN projects or plans. If the account's Free project limit blocks creation, report the actual limit and ask for the user's preferred resolution; do not pause/delete another project.
2. Inspect the project's schema before changes. The generated migration `supabase/migrations/20261117133815_invite_only_workspaces.sql` matches `supabase/schema.sql` and is ready to apply through the connector to the intended hosted project. Run security/performance advisors and address material findings. Schema tests run locally with actual Postgres/PGlite roles and policies.
3. Deploy `supabase/functions/scenario-api/index.ts` plus its imports `src/model.js` and `src/seed.json` preserving relative paths. Function name `scenario-api`. Set `verify_jwt:false`: the function does its own Supabase `auth.getUser` verification for protected actions, while shared-link lookup and one-time owner bootstrap intentionally accept their specific secret tokens. Do not remove these checks.
4. Configure Auth: public sign-ups disabled; email/password enabled; anonymous sign-in disabled; minimum password length 8 and invite/recovery token expiration one hour. Set Site URL and redirect allowlist to the actual Vercel production origin. The connector lacks Auth config management; use the authenticated dashboard or documented Management API when available.
5. Retrieve public project URL/publishable key. Set Vercel `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for preview/production. Keep service keys out of Vercel/frontend/source. Use the existing Git-linked Vercel project above, deploy tested commit, inspect logs, then verify the production origin supports the sign-in screen and public snapshot endpoint. Preview protection is separate; don't grant broad dashboard access to invitees.
6. Owner bootstrap: generate a random one-use secret locally. Insert `app_settings` row `key='bootstrap'`, JSON value `{email:'justin.cornetta@gmail.com',secretHash:<SHA256 secret>}` through privileged connector SQL. Invoke the function `bootstrap` action with that secret and the fresh exported document. It validates all cases, atomically claims/deletes the bootstrap key, creates an owner invitation/membership, and inserts the full private workspace. Keep returned token hash out of Git/logs/public artifacts. Build owner URL `https://<production>/?invite=<tokenHash>&type=invite`. The user must accept the link and enter their own password. If bootstrap fails after claiming the key, inspect actual state and repair idempotently; never overwrite a workspace blindly.
7. Compare the saved database document against the source backup exactly, including IDs, case names and all numeric values. Verify counts, owner ID and membership. Only then say existing cases are saved to Supabase. Source backup has one case; any newer user-created cases must be exported again before import. Preserve the original local copy and JSON backup.
8. Complete live tests with disposable accounts/cases: owner login/password flow, invited-member login, sign-up rejection, nonmember denial, cross-account read/write denial, autosave/readback/reload on a second session, conflict handling, snapshot immutability, unauthenticated link lookup, link revocation and removed-member denial. Do not expose private scenarios as test links. Remove or revoke test artifacts using normal reversible controls. Confirm frontend console and function logs are clean. Local fixture tests alone do not certify this.
9. Update CHECKPOINT/README with project ID, actual production URL, deployed commit and validation evidence. Commit/push is already authorized. Do not open a PR or buy a domain unless requested.

## Current preservation evidence

The fresh November 17 export `qa-artifacts/pre-cloud-backup-2026-11-17.json` matches the original backup exactly excluding export timestamp. The localhost app has one **Base case**. `qa-artifacts/pre-cloud-backup.json` and `after-cloud-local-backup.json` are identical after excluding export timestamp. They preserve the owner’s $60m FY2026 NeuroStar revenue and 96.478311m/103.479311m share inputs. The fresh `qa-artifacts/migration-source.json` was imported into the owner’s private Supabase workspace and verified by complete JSON equality. Private backup files remain gitignored; they are never published to GitHub. The existing workbook remains read-only.

## Local checks

- `npm run verify`: lint, financial tests, save-queue race/retry/conflict tests, database access tests and production build.
- `npm run test:sites`: preserves the existing Sites build contract.
- `npx --yes deno@2.9.6 check supabase/functions/scenario-api/index.ts`: Edge Function type checking.
- `node scripts/qa-cloud.mjs`: local UI-only fixture at 127.0.0.1:4181, fake API on 4180, synthetic owner@example.test with any nonempty password. It never accesses a hosted project. Fixture reset on restart; it is not a security/integration test and is not included in the deployed build.

Supabase Free projects can pause after inactivity. Keep JSON exports; this version does not claim paid backup retention or cross-browser certification. No paid services are enabled.
