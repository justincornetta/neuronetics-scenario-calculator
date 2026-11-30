import test from "node:test";
import assert from "node:assert/strict";
import { ANONYMOUS } from "../src/community.js";
import {
  appUrls,
  chunk,
  communityNotifyRecipients,
  communityPublishEmail,
  publicPublishNote,
  shownPublisherName,
} from "../src/notify.js";

test("recipients exclude publisher, opted-out, inactive and duplicate emails", () => {
  const members = [
    {
      user_id: "pub",
      email: "publisher@example.com",
      active: true,
      notify_community_publish: true,
    },
    {
      user_id: "a",
      email: "Alice@Example.com",
      active: true,
      notify_community_publish: true,
    },
    {
      user_id: "b",
      email: "alice@example.com",
      active: true,
      notify_community_publish: true,
    },
    {
      user_id: "c",
      email: "off@example.com",
      active: true,
      notify_community_publish: false,
    },
    {
      user_id: "d",
      email: "gone@example.com",
      active: false,
      notify_community_publish: true,
    },
    {
      user_id: "e",
      email: "",
      active: true,
      notify_community_publish: true,
    },
  ];
  assert.deepEqual(communityNotifyRecipients(members, "pub"), [
    { userId: "a", email: "alice@example.com" },
  ]);
});

test("shown name and notes follow Community hide settings", () => {
  assert.equal(
    shownPublisherName({ hideName: true, alias: "Secret" }, "justin"),
    ANONYMOUS,
  );
  assert.equal(
    shownPublisherName({ hideName: false, alias: "Clinic watcher" }, "justin"),
    "Clinic watcher",
  );
  assert.equal(
    shownPublisherName({ hideName: false, alias: "" }, "justin_cornetta"),
    "justin_cornetta",
  );
  assert.equal(publicPublishNote({ hideNotes: true, notes: "private" }), "");
  assert.equal(
    publicPublishNote({ hideNotes: false, notes: "  see Q4  " }),
    "see Q4",
  );
});

test("email copy stays short, escapes HTML, and links to Community", () => {
  const { subject, text, html } = communityPublishEmail({
    shownAs: 'Alex <script>',
    caseName: 'Base "case"',
    tag: "bull",
    notes: "Watch margin <b>risk</b>",
    communityUrl: "https://example.test/?view=community",
    accountUrl: "https://example.test/?panel=account",
  });
  assert.match(subject, /Alex <script>/);
  assert.match(text, /Open Community: https:\/\/example\.test\/\?view=community/);
  assert.match(text, /Label: Bull/);
  assert.match(html, /Alex &lt;script&gt;/);
  assert.match(html, /Base &quot;case&quot;/);
  assert.match(html, /Watch margin &lt;b&gt;risk&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /href="https:\/\/example\.test\/\?view=community"/);
  assert.match(html, /href="https:\/\/example\.test\/\?panel=account"/);
});

test("app URLs and batch chunking", () => {
  assert.deepEqual(appUrls("https://example.test/"), {
    communityUrl: "https://example.test/?view=community",
    accountUrl: "https://example.test/?panel=account",
  });
  assert.equal(
    appUrls("").communityUrl,
    "https://neuronetics-scenario-calculator.vercel.app/?view=community",
  );
  assert.deepEqual(
    chunk([1, 2, 3, 4, 5], 2),
    [[1, 2], [3, 4], [5]],
  );
});
