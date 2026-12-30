import test from "node:test";
import assert from "node:assert/strict";
import {
  BATCH_SIZE,
  EMAIL_FROM,
  accountLink,
  emailBatches,
  modelLink,
  newModelEmail,
} from "../src/notify.js";

test("model and account links point at the live site", () => {
  assert.equal(
    modelLink("3f2a-9"),
    "https://neuronetics-scenario-calculator.vercel.app/?model=3f2a-9",
  );
  assert.equal(
    modelLink("a b", "http://127.0.0.1:4181/"),
    "http://127.0.0.1:4181/?model=a%20b",
  );
  assert.equal(
    accountLink(),
    "https://neuronetics-scenario-calculator.vercel.app/?account=emails",
  );
});

test("new model email names the member, the case and its label", () => {
  const m = newModelEmail({
    shownAs: "Clinic watcher",
    caseName: "Margins stall",
    tag: "bear",
    note: "SG&A stays <sticky>",
    link: "https://x.test/?model=1",
    settingsLink: "https://x.test/?account=emails",
  });
  assert.equal(m.subject, "New model in Community: Margins stall");
  assert.match(
    m.text,
    /^Clinic watcher shared a new model with the community: “Margins stall” \(Bear case\)\./,
  );
  assert.match(m.text, /See it in Community: https:\/\/x\.test\/\?model=1/);
  assert.match(m.html, /href="https:\/\/x\.test\/\?model=1"/);
  assert.match(m.html, /Turn off these emails/);
  assert.match(m.text, /Their note: SG&A stays <sticky>/);
  assert.match(m.html, /SG&amp;A stays &lt;sticky&gt;/);
  const long = newModelEmail({
    note: "n".repeat(900),
    link: "",
    settingsLink: "",
  });
  assert.ok(long.text.includes(`${"n".repeat(399)}…`));
  assert.doesNotMatch(
    newModelEmail({ link: "", settingsLink: "" }).text,
    /Their note/,
  );
});

test("a hidden name stays hidden and member text is escaped", () => {
  const m = newModelEmail({
    shownAs: null,
    caseName: '<img src=x onerror="x">\n  Bull   run',
    tag: "",
    link: "https://x.test/?model=1&a=2",
    settingsLink: "https://x.test/?account=emails",
  });
  assert.match(m.text, /^A member shared a new model/);
  assert.doesNotMatch(m.html, /<img/);
  assert.match(m.html, /&lt;img src=x onerror=&quot;x&quot;&gt; Bull run/);
  assert.match(m.html, /model=1&amp;a=2/);
  assert.equal(m.subject.includes("\n"), false);
  const long = newModelEmail({
    caseName: "x".repeat(200),
    link: "",
    settingsLink: "",
  });
  assert.ok(long.subject.length < 110);
  assert.equal(
    newModelEmail({ caseName: "  ", link: "", settingsLink: "" }).subject,
    "New model in Community: Untitled case",
  );
});

test("each member gets their own email, in batches of 100, once", () => {
  const message = { subject: "s", html: "h", text: "t" };
  const people = Array.from({ length: 205 }, (_, i) => `m${i}@example.com`);
  const batches = emailBatches(
    [...people, "M0@example.com", null, ""],
    message,
  );
  assert.deepEqual(
    batches.map((b) => b.length),
    [BATCH_SIZE, BATCH_SIZE, 5],
  );
  assert.deepEqual(batches[0][0], {
    from: EMAIL_FROM,
    to: ["m0@example.com"],
    subject: "s",
    html: "h",
    text: "t",
  });
  assert.ok(batches.flat().every((e) => e.to.length === 1));
  assert.deepEqual(emailBatches([], message), []);
});

test("the tag is left out when the case is named after it", () => {
  const same = newModelEmail({ shownAs: "Pat", caseName: "Base case", tag: "base", link: "x", settingsLink: "y" });
  assert.ok(same.text.includes("“Base case”."));
  assert.ok(!same.text.includes("(Base case)"));
  const other = newModelEmail({ shownAs: "Pat", caseName: "Q3 plan", tag: "base", link: "x", settingsLink: "y" });
  assert.ok(other.text.includes("“Q3 plan” (Base case)."));
});
