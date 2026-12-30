// "New model shared" emails. When a member first shows a case in Community,
// every other active member who has these emails turned on gets one short
// email with a link that opens that model. Pure helpers, shared by
// scenario-api and the tests.

export const SITE_URL = "https://neuronetics-scenario-calculator.vercel.app";
export const EMAIL_FROM =
  "Neuronetics Scenarios <no-reply@mail.justincornetta.com>";
// A member can announce at most this many models a day; publishing more still
// works, it just sends no more emails until tomorrow.
export const ANNOUNCEMENTS_PER_DAY = 3;
// Resend's batch endpoint takes up to 100 emails per call.
export const BATCH_SIZE = 100;
const TAG_LABEL = { base: "Base case", bull: "Bull case", bear: "Bear case" };

// Link that opens one shared model (by its publication id) after sign-in.
export function modelLink(publicationId, site = SITE_URL) {
  return `${site.replace(/\/+$/, "")}/?model=${encodeURIComponent(publicationId)}`;
}
export function accountLink(site = SITE_URL) {
  return `${site.replace(/\/+$/, "")}/?account=emails`;
}

const escapeHtml = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
// Names are member-typed text: keep them on one line and short in a subject.
const oneLine = (s, max) => {
  const t = String(s || "")
    .replace(/\s+/g, " ")
    .trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

// shownAs is null when the member hid their name.
// note is the member's note for viewers, which Community shows on the model.
export function newModelEmail({
  shownAs,
  caseName,
  tag,
  note,
  link,
  settingsLink,
}) {
  const who = oneLine(shownAs, 40) || "A member";
  const name = oneLine(caseName, 80) || "Untitled case";
  const tagLabel = TAG_LABEL[tag] || "";
  // Skip the tag when the case is already named after it ("Base case" (Base case)).
  const label = tagLabel && tagLabel.toLowerCase() !== String(name).trim().toLowerCase() ? tagLabel : "";
  const subject = `New model in Community: ${name}`;
  const lead = `${who} shared a new model with the community: “${name}”${label ? ` (${label})` : ""}.`;
  // Keep line breaks the member typed; cap the length for an email.
  const shortNote = String(note || "")
    .replace(/\r\n?/g, "\n")
    .trim();
  const noteText =
    shortNote.length > 400 ? `${shortNote.slice(0, 399)}…` : shortNote;
  const text = [
    lead,
    ...(noteText ? ["", `Their note: ${noteText}`] : []),
    "",
    `See it in Community: ${link}`,
    "",
    `You get this email because you’re a member of the Neuronetics (STIM) Financial Model. To stop these emails, turn them off on your Account page: ${settingsLink}`,
  ].join("\n");
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f4ef;font-family:Inter,Arial,sans-serif;color:#22211e">
<div style="max-width:520px;margin:0 auto;background:#fffdf9;border:1px solid #d8d1c7;border-radius:8px;padding:28px">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:.06em;color:#747169">NEURONETICS (STIM) FINANCIAL MODEL</p>
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3">A new model was shared</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.5">${escapeHtml(lead)}</p>
${noteText ? `<p style="margin:0 0 24px;padding:12px 14px;border-left:3px solid #d8d1c7;font-size:14px;line-height:1.5;white-space:pre-line">${escapeHtml(noteText)}</p>` : ""}
<p style="margin:0 0 24px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#8e6214;color:#fffdf9;text-decoration:none;font-weight:600;padding:11px 18px;border-radius:6px">View the model</a></p>
<p style="margin:0;font-size:12px;line-height:1.5;color:#747169">You get this email because you’re a member of the Neuronetics (STIM) Financial Model. <a href="${escapeHtml(settingsLink)}" style="color:#747169">Turn off these emails</a> on your Account page.</p>
</div></body></html>`;
  return { subject, text, html };
}

// One email per recipient (nobody sees anyone else's address), in batches.
export function emailBatches(recipients, message, from = EMAIL_FROM) {
  const unique = [
    ...new Set(recipients.filter(Boolean).map((e) => e.toLowerCase())),
  ];
  const batches = [];
  for (let i = 0; i < unique.length; i += BATCH_SIZE)
    batches.push(
      unique.slice(i, i + BATCH_SIZE).map((to) => ({
        from,
        to: [to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      })),
    );
  return batches;
}
