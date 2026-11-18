import test from "node:test";
import assert from "node:assert/strict";
import {
  ACCOUNT_EMAIL_DOMAIN,
  formatRecoveryCode,
  isInviteCode,
  newRecoveryCode,
  normalizeRecoveryCode,
  normalizeUsername,
  passwordProblem,
  usernameEmail,
  usernameProblem,
} from "../src/accounts.js";

test("usernames are case-insensitive, trimmed and limited to safe characters", () => {
  assert.equal(normalizeUsername("  @Justin_C "), "justin_c");
  assert.equal(usernameProblem("Justin_C"), "");
  assert.match(usernameProblem("ab"), /at least 3/);
  assert.match(usernameProblem("a".repeat(25)), /24 characters/);
  assert.match(usernameProblem("jane doe"), /letters, numbers/);
  assert.match(usernameProblem("jane.doe"), /letters, numbers/);
  assert.match(usernameProblem("jane@x.com"), /letters, numbers/);
  assert.match(usernameProblem("Admin"), /reserved/);
  assert.equal(usernameEmail("Justin_C"), `justin_c@${ACCOUNT_EMAIL_DOMAIN}`);
});

test("passwords need 8+ characters and fit the 72-byte limit", () => {
  assert.match(passwordProblem("short"), /at least 8/);
  assert.equal(passwordProblem("eightchr"), "");
  assert.equal(passwordProblem("a".repeat(72)), "");
  assert.match(passwordProblem("a".repeat(73)), /72/);
  assert.match(passwordProblem("é".repeat(40)), /72/); // 80 bytes
});

test("recovery codes are 4×5 unambiguous characters and forgive typing slips", () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const code = newRecoveryCode();
    assert.match(code, /^[0-9A-HJKMNP-TV-Z]{5}(-[0-9A-HJKMNP-TV-Z]{5}){3}$/);
    seen.add(code);
  }
  assert.equal(seen.size, 200);
  assert.equal(normalizeRecoveryCode("abcde fghjk-mnpqr stvwx"), "ABCDEFGHJKMNPQRSTVWX");
  assert.equal(normalizeRecoveryCode("O0IL1-00000-00000-00000"), "00111000000000000000");
  assert.equal(normalizeRecoveryCode("ABCDE-FGHJK-MNPQR-STVW"), null);
  assert.equal(normalizeRecoveryCode("ABCDE-FGHJK-MNPQR-STVWU"), null); // U not used
  assert.equal(formatRecoveryCode("abcdefghjkmnpqrstvwx"), "ABCDE-FGHJK-MNPQR-STVWX");
});

test("invite codes must be 64 lowercase hex characters", () => {
  assert.equal(isInviteCode("a".repeat(64)), true);
  assert.equal(isInviteCode("A".repeat(64)), false);
  assert.equal(isInviteCode("a".repeat(63)), false);
  assert.equal(isInviteCode(undefined), false);
});
