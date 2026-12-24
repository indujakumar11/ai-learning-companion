// tests/search.test.ts - words, merging, and above all: who may see what.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Chunk } from "../src/lib/chunk";
import { openDb } from "../src/lib/db";
import { listDocuments, removeDocument } from "../src/lib/documents";
import { fuse } from "../src/lib/fuse";
import { hybridSearch } from "../src/lib/hybrid";
import { coverage, keywordSearch, words } from "../src/lib/keyword";
import { saveDocument } from "../src/lib/store";

const same = async (texts: string[]) => texts.map(() => Array.from({ length: 768 }, () => 1));
const chunk = (source: string, text: string): Chunk => ({ id: `${source}#0`, source, headings: [], page: null, text });

test("codes stay whole and also match in parts", () => {
  assert.deepEqual(words("The ERR-4021 refunds"), ["err-4021", "err", "4021", "refund"]);
  assert.equal(coverage("refund ERR-4021", "refunds are slow"), 0.25);
});

test("a rare word is worth more than a common one", () => {
  const documents = ["cat cat dog", "cat bird", "zebra dog dog dog"].map((text, i) => ({ id: `d${i + 1}`, text }));
  const [best] = keywordSearch("zebra", documents);
  assert.equal(best.id, "d3");
  assert.ok(Math.abs(best.score - Math.log(1 + 2.5 / 1.5) * 0.88) < 1e-9); // worked out by hand
  assert.deepEqual(keywordSearch("whale", documents), []);
});

test("merging uses positions", () => {
  const list = (ids: string) => [...ids].map((id) => ({ id }));
  assert.deepEqual(fuse([list("abc"), list("cbd")]), ["c", "b", "a", "d"]);
});

test("nobody can find, list or remove another person's documents", async () => {
  const db = await openDb();
  await saveDocument(db, "asha", "plan.md", [chunk("plan.md", "Asha's secret plan")], same);
  await saveDocument(db, "ben", "plan.md", [chunk("plan.md", "Ben's holiday plan")], same);

  for (const question of ["secret plan", "Asha", "' OR 1=1 --"]) {
    const hits = await hybridSearch(db, { ownerId: "ben" }, question, 10, same);
    assert.deepEqual(hits.map((hit) => hit.text), ["Ben's holiday plan"]);
  }
  assert.deepEqual(await hybridSearch(db, { ownerId: "ben' OR '1'='1" }, "plan", 10, same), []);
  assert.deepEqual(await hybridSearch(db, { ownerId: "ben", source: "other.md" }, "plan", 10, same), []);

  assert.equal(await removeDocument(db, "ben", "plan.md"), true);
  assert.deepEqual(await listDocuments(db, "asha"), [{ source: "plan.md", pages: null, chunks: 1 }]);
  await db.close();
});
