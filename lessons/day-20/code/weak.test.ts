// These tests look fine, and they pass. How much do they prove?
import assert from "node:assert/strict";
import { test } from "node:test";
import { RateLimiter } from "../src/lib/rate-limit";

test("creates a limiter", () => {
  assert.ok(new RateLimiter(2, 1));
});

test("returns a number", () => {
  assert.equal(typeof new RateLimiter(2, 1).secondsToWait("asha"), "number");
});

test("allows a visitor", () => {
  const limiter = new RateLimiter(2, 1);
  assert.ok(limiter.secondsToWait("asha") >= 0);
});
