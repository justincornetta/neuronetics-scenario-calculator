// Community publication email copy and recipient rules. Shared by scenario-api
// (Resend) and unit tests. Only public Community fields belong in the message;
// private cases and hidden name/notes/numbers must never appear.
import { ANONYMOUS, TAGS } from "./community.js";

export const NOTIFY_FROM =
  "Neuronetics Scenarios <no-reply@mail.justincornetta.com>";
export const NOTIFY_COOLDOWN_MS = 24 * 3600e3;
export const RESEND_BATCH_MAX = 100;

// Active members who opted in, excluding the publisher. Deduped by email.
export function communityNotifyRecipients(members, publisherId) {
  const seen = new Set();
  const out = [];
  for (const m of members) {
    if (!m || m.user_id === publisherId || m.active === false) continue;
    if (m.notify_community_publish === false) continue;
    const email = String(m.email || "")
      .trim()
      .toLowerCase();
    if (!email || !email.includes("@") || seen.has(email)) continue;
    seen.add(email);
    out.push({ userId: m.user_id, email });
  }
  return out;
}

export function shownPublisherName(settings, username) {
  if (settings?.hideName) return ANONYMOUS;
  const alias = String(settings?.alias || "").trim();
  if (alias) return alias;
  if (username) return username;
  return "A member";
}

export function publicPublishNote(settings) {
  if (settings?.hideNotes) return "";
  return String(settings?.notes || "").trim();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function tagLabel(tag) {
  return Object.hasOwn(TAGS, tag) ? TAGS[tag] : "";
}

// Short transactional email. Figures stay on the Community page (and are
// omitted entirely when the publisher hid numbers).
export function communityPublishEmail({
  shownAs,
  caseName,
  tag = "",
  notes = "",
  communityUrl,
  accountUrl,
}) {
  const who = String(shownAs || ANONYMOUS).trim() || ANONYMOUS;
  const name = String(caseName || "Untitled model").trim() || "Untitled model";
  const label = tagLabel(tag);
  const note = String(notes || "").trim();
  const subject = `${who} shared a model on Community`;
  const lines = [
    `${who} shared “${name}” with Community.`,
    label ? `Label: ${label}.` : "",
    note ? `Note: ${note}` : "",
    "",
    `Open Community: ${communityUrl}`,
    "",
    `Turn off these emails any time on your Account page: ${accountUrl}`,
  ].filter((line, i, all) => line !== "" || (all[i - 1] && all[i - 1] !== ""));
  const text = lines.join("\n");
  const noteHtml = note
    ? `<p style="margin:12px 0 0;color:#45443f;font-size:14px;line-height:1.5">${escapeHtml(note)}</p>`
    : "";
  const tagHtml = label
    ? `<p style="margin:8px 0 0;color:#747169;font-size:13px">Label: ${escapeHtml(label)}</p>`
    : "";
  const html = `<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#f6f4ef;font-family:Arial,Helvetica,sans-serif;color:#1b1714">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f4ef;padding:28px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:520px;background:#fffdf9;border:1px solid #d8d1c7;border-radius:6px;padding:28px 24px">
        <tr><td>
          <p style="margin:0;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#8e6214">Neuronetics scenarios</p>
          <h1 style="margin:10px 0 0;font-size:22px;line-height:1.3;font-weight:700">New model on Community</h1>
          <p style="margin:16px 0 0;font-size:15px;line-height:1.55">${escapeHtml(who)} shared <strong>${escapeHtml(name)}</strong> with Community.</p>
          ${tagHtml}
          ${noteHtml}
          <p style="margin:22px 0 0">
            <a href="${escapeHtml(communityUrl)}" style="display:inline-block;background:#8e6214;color:#fffdf9;text-decoration:none;padding:10px 16px;border-radius:4px;font-size:14px;font-weight:600">Open Community</a>
          </p>
          <p style="margin:18px 0 0;font-size:13px;line-height:1.5;color:#747169">Figures and the full model stay on the Community page. <a href="${escapeHtml(accountUrl)}" style="color:#8e6214">Stop these emails</a> on your Account page.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
  return { subject, text, html };
}

export function appUrls(origin) {
  const base = String(origin || "")
    .trim()
    .replace(/\/$/, "");
  const root =
    base || "https://neuronetics-scenario-calculator.vercel.app";
  return {
    communityUrl: `${root}/?view=community`,
    accountUrl: `${root}/?panel=account`,
  };
}

export function chunk(items, size = RESEND_BATCH_MAX) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
