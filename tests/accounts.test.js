import test from "node:test";
import assert from "node:assert/strict";
import {
  emailProblem,
  isInviteCode,
  normalizeEmail,
  normalizeUsername,
  passwordProblem,
  resetReturnUrl,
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
});

test("emails are trimmed, lower-cased and checked for a plausible shape", () => {
  assert.equal(normalizeEmail("  Jane.Doe@Example.COM "), "jane.doe@example.com");
  assert.equal(emailProblem("jane@example.com"), "");
  assert.match(emailProblem(""), /Enter your email/);
  assert.match(emailProblem("jane"), /valid email/);
  assert.match(emailProblem("jane@example"), /valid email/);
  assert.match(emailProblem("ja ne@example.com"), /valid email/);
  assert.match(emailProblem(`${"a".repeat(250)}@x.co`), /valid email/);
});

test("passwords need 8+ characters and fit the 72-byte limit", () => {
  assert.match(passwordProblem("short"), /at least 8/);
  assert.equal(passwordProblem("eightchr"), "");
  assert.equal(passwordProblem("a".repeat(72)), "");
  assert.match(passwordProblem("a".repeat(73)), /72/);
  assert.match(passwordProblem("é".repeat(40)), /72/); // 80 bytes
});

test("invite codes must be 64 lowercase hex characters", () => {
  assert.equal(isInviteCode("a".repeat(64)), true);
  assert.equal(isInviteCode("A".repeat(64)), false);
  assert.equal(isInviteCode("a".repeat(63)), false);
  assert.equal(isInviteCode(undefined), false);
});

test("a password reset returns to the address it was requested from", () => {
  const at = (url) => resetReturnUrl(new URL(url));
  const own = "https://neuronetics-scenario-calculator.vercel.app";
  const site = "https://justincornetta.com/neuronetics-model";
  assert.equal(at(`${own}/?model=1`), `${own}/`);
  assert.equal(at(site), site);
  assert.equal(at(`${site}/?account=emails`), site);
});
