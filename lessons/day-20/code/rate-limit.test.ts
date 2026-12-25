// tests/rate-limit.test.ts - exact values, limits, and a clock that we control.
import assert from "node:assert/strict";
import { test } from "node:test";
import { RateLimiter } from "../src/lib/rate-limit";

function setup() {
  const clock = { time: 1_000_000 };
  const limiter = new RateLimiter(2, 0.5, () => clock.time); // 2 at once, then one every 2 seconds
  return { clock, wait: (visitor = "asha") => limiter.secondsToWait(visitor) };
}

test("two calls are fine, the third has to wait 2 seconds", () => {
  const { wait } = setup();
  assert.deepEqual([wait(), wait(), wait()], [0, 0, 2]);
});

test("a call comes back after exactly 2 seconds, not before", () => {
  const { clock, wait } = setup();
  wait();
  wait();
  clock.time += 1_000;
  assert.equal(wait(), 1);
  clock.time += 1_000;
  assert.equal(wait(), 0);
  assert.equal(wait(), 2);
});

test("a long break never gives more than 2 calls", () => {
  const { clock, wait } = setup();
  wait();
  clock.time += 3_600_000;
  assert.deepEqual([wait(), wait(), wait()], [0, 0, 2]);
});

test("one visitor cannot use up the calls of another", () => {
  const { wait } = setup();
  wait("asha");
  wait("asha");
  assert.equal(wait("ben"), 0);
});
