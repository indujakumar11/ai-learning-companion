// scripts/vector-check.ts - check the maths with answers worked out by hand.
import assert from "node:assert/strict";
import { cosine, dot, nearest } from "../src/lib/vector";

assert.equal(dot([1, 2, 3], [4, 5, 6]), 32); // 4 + 10 + 18
assert.equal(cosine([1, 0], [1, 0]), 1); // same direction
assert.equal(cosine([1, 0], [0, 1]), 0); // at right angles
assert.equal(cosine([1, 0], [-1, 0]), -1); // opposite
assert.ok(Math.abs(cosine([1, 1], [5, 5]) - 1) < 1e-9); // longer, but the same direction
assert.equal(cosine([0, 0], [1, 1]), 0); // no direction at all: 0, not NaN
assert.throws(() => dot([1, 2], [1, 2, 3]), /Different lengths/);

const pins = [
  { name: "left", vector: [-1, 0] },
  { name: "right", vector: [1, 0.1] },
];
assert.equal(nearest([1, 0], pins, 1)[0].item.name, "right");
console.log("The maths is right.");
