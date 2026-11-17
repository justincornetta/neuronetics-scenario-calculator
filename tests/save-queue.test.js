import test from "node:test";
import assert from "node:assert/strict";
import { createSaveQueue } from "../src/save-queue.js";
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
};
test("writes serialize and retain newest edits while a previous save is pending", async () => {
  const first = deferred(),
    calls = [],
    saved = [];
  const queue = createSaveQueue({
    revision: 4,
    save: async (doc, revision) => {
      calls.push([doc, revision]);
      if (calls.length === 1) await first.promise;
      return { revision: revision + 1 };
    },
    onStatus: () => {},
    onSaved: (d) => saved.push(d),
  });
  const pending = queue.enqueue("first");
  queue.enqueue("second");
  queue.enqueue("latest");
  assert.equal(calls.length, 1);
  assert.equal(queue.dirty, true);
  first.resolve();
  await pending;
  assert.deepEqual(calls, [
    ["first", 4],
    ["latest", 5],
  ]);
  assert.deepEqual(saved, ["first", "latest"]);
  assert.equal(queue.revision, 6);
  assert.equal(queue.dirty, false);
});
test("failed writes keep pending edits and retry using the unchanged revision", async () => {
  const calls = [],
    statuses = [];
  let fail = true;
  const queue = createSaveQueue({
    revision: 9,
    save: async (doc, rev) => {
      calls.push([doc, rev]);
      if (fail) throw Error("offline");
      return { revision: rev + 1 };
    },
    onStatus: (s) => statuses.push(s),
    onSaved: () => {},
  });
  await queue.enqueue("old");
  await queue.enqueue("latest");
  assert.equal(calls.length, 1);
  assert.equal(queue.dirty, true);
  assert.equal(queue.revision, 9);
  fail = false;
  await queue.retry();
  assert.deepEqual(calls, [
    ["old", 9],
    ["latest", 9],
  ]);
  assert.equal(queue.dirty, false);
  assert.equal(statuses.at(-1), "saved");
});
test("a conflict stops saving and never advances the server revision", async () => {
  let writes = 0,
    lastError;
  const queue = createSaveQueue({
    revision: 2,
    save: async () => {
      writes++;
      throw Object.assign(Error("conflict"), { conflict: true });
    },
    onStatus: (_s, e) => {
      if (e) lastError = e;
    },
    onSaved: () => assert.fail("conflicted document must not be marked saved"),
  });
  await queue.enqueue({ private: "edits" });
  await queue.enqueue({ private: "newer edits" });
  await queue.flush();
  assert.equal(writes, 1);
  assert.equal(lastError.conflict, true);
  assert.equal(queue.revision, 2);
  assert.equal(queue.dirty, true);
});
