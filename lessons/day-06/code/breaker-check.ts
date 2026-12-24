// scripts/breaker-check.ts - test the breaker with a pretend clock.
import assert from "node:assert/strict";
import { CircuitBreaker } from "../src/lib/breaker";

let time = 0;
const breaker = new CircuitBreaker(3, 1000, () => time);

breaker.failed();
breaker.failed();
assert.equal(breaker.canCall(), true, "two failures: still closed");
breaker.failed();
assert.equal(breaker.canCall(), false, "three failures: open");
time = 1000;
assert.equal(breaker.canCall(), true, "after the pause: one trial");
breaker.failed();
assert.equal(breaker.canCall(), false, "the trial failed: open again");
time = 2000;
breaker.succeeded();
assert.equal(breaker.canCall(), true, "a success closes it");
console.log("All breaker checks passed.");
