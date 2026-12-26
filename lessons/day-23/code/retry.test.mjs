// retry.test.mjs - node --test retry.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { withRetry } from "./retry.mjs";

const fail = (status) => Object.assign(new Error(`status ${status}`), { status });
/** Fails with each status in turn, then answers "ok". The clock is fake: it only writes down the waits. */
function setup(...statuses) {
  const seen = { calls: 0, waits: [] };
  const call = async () => { seen.calls++; const status = statuses.shift(); if (status) throw fail(status); return "ok"; };
  return { seen, call, options: { retries: 3, baseMs: 500, sleep: async (ms) => { seen.waits.push(ms); }, random: () => 1 } };
}

test("no error: one call, no waiting", async () => {
  const { seen, call, options } = setup();
  assert.equal(await withRetry(call, options), "ok");
  assert.deepEqual(seen, { calls: 1, waits: [] });
});
test("429 and 529 pass by waiting, and each wait is twice as long", async () => {
  const { seen, call, options } = setup(429, 529);
  assert.equal(await withRetry(call, options), "ok");
  assert.deepEqual(seen, { calls: 3, waits: [500, 1000] });
});
test("401 is my own mistake: no second try", async () => {
  const { seen, call, options } = setup(401);
  await assert.rejects(withRetry(call, options), /status 401/);
  assert.equal(seen.calls, 1);
});
test("it gives up after 3 retries, without a last useless wait", async () => {
  const { seen, call, options } = setup(503, 503, 503, 503, 503);
  await assert.rejects(withRetry(call, options), /status 503/);
  assert.deepEqual(seen, { calls: 4, waits: [500, 1000, 2000] });
});
test("chance makes the wait shorter, but never less than half", async () => {
  const { seen, call, options } = setup(429);
  await withRetry(call, { ...options, random: () => 0 });
  assert.deepEqual(seen.waits, [250]);
});
