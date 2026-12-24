// tests/measure.test.ts - a measuring tape that lies is worse than none.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { HybridHit } from "../src/lib/hybrid";
import { diagnose, gotWorse, recall, reciprocalRank } from "../src/lib/measure";

const hit = (text: string, score: number): HybridHit => ({ id: text, source: "a", headings: [], page: 1, text, score, coverage: 0 });
const relevant = (h: HybridHit) => h.score >= 0.3;

test("recall and rank match numbers worked out by hand", () => {
  const texts = ["about cats", "about  DOGS", "about birds"];
  assert.equal(recall(texts, ["about dogs"]), 1); // spaces and capitals don't matter
  assert.equal(recall(texts, ["dogs", "whales"]), 0.5);
  assert.equal(reciprocalRank(texts, ["birds"]), 1 / 3);
  assert.equal(reciprocalRank(texts, ["whales"]), 0);
});

test("the diagnosis names the stage that lost the text", () => {
  const hits = [hit("a", 0.9), hit("b", 0.8), hit("c", 0.7), hit("d", 0.6), hit("e", 0.1)];
  const stage = (need: string) => diagnose(hits, need, relevant).split(" (")[0];
  assert.equal(stage("b"), "IN THE PROMPT");
  assert.equal(stage("d"), "RANKED TOO LOW");
  assert.equal(stage("e"), "STOPPED BY THE GATE");
  assert.equal(stage("z"), "NOT IN THE INDEX");
});

test("a better number cannot hide a worse one", () => {
  assert.deepEqual(gotWorse({ recall: 0.7, rank: 0.99 }, { recall: 0.8, rank: 0.5 }), ["recall"]);
  assert.deepEqual(gotWorse({ recall: 0.79 }, { recall: 0.8 }), []); // a small wobble
  assert.deepEqual(gotWorse({}, { recall: 0.8 }), ["recall"]); // missing counts as worse
});
