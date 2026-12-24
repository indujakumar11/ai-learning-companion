// tests/store.test.ts - a real Postgres in memory, and a pretend embedder that counts.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Chunk } from "../src/lib/chunk";
import { openDb } from "../src/lib/db";
import { listDocuments, removeDocument } from "../src/lib/documents";
import { saveDocument, searchChunks } from "../src/lib/store";

const chunk = (n: number, text: string, source = "a.md"): Chunk => ({ id: `${source}#${n}`, source, headings: ["Top"], page: null, text });

function pretendEmbedder() {
  const seen: string[] = [];
  const embedTexts = async (texts: string[]) => {
    seen.push(...texts);
    // "cat" points one way, everything else points another way
    return texts.map((text) => Array.from({ length: 768 }, (_, i) => (i === (text.includes("cat") ? 0 : 1) ? 1 : 0)));
  };
  return { seen, embedTexts };
}

test("saving again embeds only what changed, and removes what is gone", async () => {
  const db = await openDb();
  const { seen, embedTexts } = pretendEmbedder();
  const first = [chunk(0, "about a cat"), chunk(1, "about a dog"), chunk(2, "about a bird")];

  assert.deepEqual(await saveDocument(db, "a.md", first, embedTexts), { embedded: 3, unchanged: 0, deleted: 0 });
  assert.deepEqual(await saveDocument(db, "a.md", first, embedTexts), { embedded: 0, unchanged: 3, deleted: 0 });
  const edited = [first[0], chunk(1, "about a horse")];
  assert.deepEqual(await saveDocument(db, "a.md", edited, embedTexts), { embedded: 1, unchanged: 1, deleted: 1 });
  assert.equal(seen.length, 4);

  const [best] = await searchChunks(db, "cat?", 1, embedTexts);
  assert.equal(best.text, "about a cat");
  assert.deepEqual(best.headings, ["Top"]);
  await db.close();
});

test("documents can be listed and removed", async () => {
  const db = await openDb();
  const { embedTexts } = pretendEmbedder();
  await saveDocument(db, "a.md", [chunk(0, "one"), chunk(1, "two")], embedTexts);
  await saveDocument(db, "b.md", [chunk(0, "three", "b.md")], embedTexts);

  assert.deepEqual(await listDocuments(db), [{ source: "a.md", chunks: 2 }, { source: "b.md", chunks: 1 }]);
  assert.equal(await removeDocument(db, "a.md"), true);
  assert.equal(await removeDocument(db, "a.md"), false);
  assert.deepEqual(await listDocuments(db), [{ source: "b.md", chunks: 1 }]);
  await db.close();
});
