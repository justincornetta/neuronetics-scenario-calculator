// Account rules shared by the browser app and the scenario-api function.
// No imports, so it runs unchanged in Vite and Deno.
//
// People sign in with email + password. The username is a display name
// (shown instead of the email once scenarios can be published); it is not
// used to sign in.

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt limit used by Supabase Auth
export const INVITE_DAYS = 7;

const USERNAME_RULE = /^[a-z0-9_]{3,24}$/;
const RESERVED = new Set([
  "admin",
  "administrator",
  "owner",
  "root",
  "support",
  "system",
  "neuronetics",
  "community",
  "anonymous",
]);

export function normalizeUsername(value) {
  return String(value ?? "")
    .trim()
    .replace(/^@/, "")
    .toLowerCase();
}

// Returns a plain-language problem, or "" when the username is acceptable.
export function usernameProblem(value) {
  const u = normalizeUsername(value);
  if (u.length < 3) return "Use at least 3 characters.";
  if (u.length > 24) return "Use 24 characters or fewer.";
  if (!USERNAME_RULE.test(u))
    return "Use only letters, numbers and underscores (_).";
  if (RESERVED.has(u)) return "That username is reserved. Try another.";
  return "";
}

export function normalizeEmail(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

export function emailProblem(value) {
  const e = normalizeEmail(value);
  if (!e) return "Enter your email address.";
  if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    return "Enter a valid email address.";
  return "";
}

export function passwordProblem(value) {
  const p = String(value ?? "");
  if (p.length < PASSWORD_MIN)
    return `Use at least ${PASSWORD_MIN} characters.`;
  if (new TextEncoder().encode(p).length > PASSWORD_MAX)
    return `Use ${PASSWORD_MAX} characters or fewer.`;
  return "";
}

// Invite codes are 256-bit random hex strings carried in ?join=<code>.
export function isInviteCode(value) {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

// The app is also shown at justincornetta.com/neuronetics-model. A password
// reset has to return to the address it was requested from; both are on the
// Supabase redirect list.
export const SITE_PATH = "/neuronetics-model";
export function resetReturnUrl({ origin, pathname }) {
  const underPath =
    pathname === SITE_PATH || pathname.startsWith(`${SITE_PATH}/`);
  return `${origin}${underPath ? SITE_PATH : "/"}`;
}
