// Username accounts: shared by the browser app and the scenario-api function.
// No imports, so it runs unchanged in Vite and Deno.
//
// Supabase Auth needs an email for every user, so each username maps to a
// hidden internal address that is never shown and never receives mail.

export const ACCOUNT_EMAIL_DOMAIN = "users.neuronetics-scenarios.invalid";
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt limit used by Supabase Auth
export const INVITE_DAYS = 7;
export const RECOVERY_MAX_ATTEMPTS = 5;
export const RECOVERY_LOCK_MINUTES = 15;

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

export function usernameEmail(value) {
  return `${normalizeUsername(value)}@${ACCOUNT_EMAIL_DOMAIN}`;
}

export function passwordProblem(value) {
  const p = String(value ?? "");
  if (p.length < PASSWORD_MIN)
    return `Use at least ${PASSWORD_MIN} characters.`;
  if (new TextEncoder().encode(p).length > PASSWORD_MAX)
    return `Use ${PASSWORD_MAX} characters or fewer.`;
  return "";
}

// Recovery codes: 20 characters of Crockford base32 (100 bits), shown as
// four groups of five. Ambiguous letters are mapped when the user types them.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 20;

export function newRecoveryCode(random = (n) => crypto.getRandomValues(n)) {
  const bytes = random(new Uint8Array(CODE_LENGTH));
  let raw = "";
  for (const b of bytes) raw += ALPHABET[b & 31];
  return formatRecoveryCode(raw);
}

export function normalizeRecoveryCode(value) {
  const raw = String(value ?? "")
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  if (raw.length !== CODE_LENGTH) return null;
  for (const ch of raw) if (!ALPHABET.includes(ch)) return null;
  return raw;
}

export function formatRecoveryCode(value) {
  const raw = normalizeRecoveryCode(value);
  return raw ? raw.match(/.{5}/g).join("-") : null;
}

// Invite codes are 256-bit random hex strings carried in ?join=<code>.
export function isInviteCode(value) {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}
