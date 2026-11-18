#!/usr/bin/env bash
# Point Supabase Auth's emails (password resets) at Resend, without the dashboard.
# Run it yourself in a terminal: both secrets are typed at hidden prompts, sent
# straight to the Supabase Management API over HTTPS, and never written to disk
# or echoed. Nothing else in the project's Auth settings is changed.
set -euo pipefail

PROJECT_REF="vnrsnssftgatproudqiv"
SENDER="no-reply@mail.justincornetta.com"
SENDER_NAME="Neuronetics Scenarios"
API="https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth"
REPLY=$(mktemp)   # private (0600); the reply may echo settings, so it is deleted at exit
trap 'rm -f "$REPLY"' EXIT

trim() { local v="$1"; v="${v#"${v%%[![:space:]]*}"}"; printf '%s' "${v%"${v##*[![:space:]]}"}"; }
echo "1) Supabase PERSONAL access token: starts with sbp_ (not a project API key)."
echo "   Make one at https://supabase.com/dashboard/account/tokens -> Generate new token."
while [[ "${SUPABASE_ACCESS_TOKEN:-}" != sbp_* ]]; do
  [[ -n "${SUPABASE_ACCESS_TOKEN:-}" ]] && echo "   That doesn't start with sbp_, so it isn't a personal access token. Try again."
  read -rsp "   Paste it and press Return (hidden): " SUPABASE_ACCESS_TOKEN; echo
  SUPABASE_ACCESS_TOKEN=$(trim "$SUPABASE_ACCESS_TOKEN")
done
echo "   Token looks right."
echo "2) Resend API key: starts with re_."
RESEND_API_KEY=""
while [[ "$RESEND_API_KEY" != re_* ]]; do
  [[ -n "$RESEND_API_KEY" ]] && echo "   That doesn't start with re_. Try again."
  read -rsp "   Paste it and press Return (hidden): " RESEND_API_KEY; echo
  RESEND_API_KEY=$(trim "$RESEND_API_KEY")
done
echo "   Key looks right. Saving..."

body=$(SENDER="$SENDER" SENDER_NAME="$SENDER_NAME" RESEND_API_KEY="$RESEND_API_KEY" node -e '
  process.stdout.write(JSON.stringify({
    smtp_admin_email: process.env.SENDER,
    smtp_sender_name: process.env.SENDER_NAME,
    smtp_host: "smtp.resend.com",
    smtp_port: "465",
    smtp_user: "resend",
    smtp_pass: process.env.RESEND_API_KEY,
  }));')
unset RESEND_API_KEY

status=$(curl -sS -o $REPLY -w "%{http_code}" -X PATCH "$API" \
  -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}" -H "Content-Type: application/json" \
  --data-binary @- <<<"$body")
unset body
if [[ "$status" != "200" ]]; then
  echo "Supabase refused the change (HTTP $status). Nothing was saved."
  node -e 'try{const r=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));console.log(r.message||r.error||"")}catch{}' "$REPLY"
  unset SUPABASE_ACCESS_TOKEN; exit 1
fi
# Show only the non-secret settings that are now in place.
node -e 'const r=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));
  console.log("Saved. Supabase now sends auth email as:", `${r.smtp_sender_name} <${r.smtp_admin_email}>`, "via", `${r.smtp_host}:${r.smtp_port}`);
  console.log("Email rate limit:", r.rate_limit_email_sent ?? "default", "per hour");' "$REPLY"
unset SUPABASE_ACCESS_TOKEN
echo "Done. You can revoke the Supabase access token now if you made it just for this."
