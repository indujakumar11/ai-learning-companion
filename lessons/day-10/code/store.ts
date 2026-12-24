// src/lib/store.ts - save chunks with their vectors, and search them.
import { createHash } from "node:crypto";
import { textForEmbedding, type Chunk } from "./chunk";
import type { Db } from "./db";
import { embed, EMBED_MODEL } from "./embed";

export type SearchHit = Chunk & { score: number };

const hashOf = (chunk: Chunk) => createHash("sha256").update(`${EMBED_MODEL}\n${textForEmbedding(chunk)}`).digest("hex");

/** Make the database match the document. Only new or changed chunks are embedded. */
export async function saveDocument(db: Db, source: string, chunks: Chunk[], embedTexts = embed) {
  const { rows } = await db.query<{ id: string; hash: string }>("SELECT id, hash FROM chunks WHERE source = $1", [source]);
  const stored = new Map(rows.map((row) => [row.id, row.hash]));
  const changed = chunks.filter((chunk) => stored.get(chunk.id) !== hashOf(chunk));
  const removed = [...stored.keys()].filter((id) => !chunks.some((chunk) => chunk.id === id));

  // The slow part comes first, so the transaction below is short.
  const vectors = await embedTexts(changed.map(textForEmbedding), "document");

  await db.transaction(async (tx) => {
    for (const [i, chunk] of changed.entries()) {
      await tx.query(
        `INSERT INTO chunks (id, source, headings, page, content, hash, model, embedding)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::vector)
         ON CONFLICT (id) DO UPDATE SET
           headings = EXCLUDED.headings, page = EXCLUDED.page, content = EXCLUDED.content,
           hash = EXCLUDED.hash, model = EXCLUDED.model, embedding = EXCLUDED.embedding`,
        [chunk.id, source, chunk.headings, chunk.page, chunk.text, hashOf(chunk), EMBED_MODEL, JSON.stringify(vectors[i])],
      );
    }
    await tx.query("DELETE FROM chunks WHERE id = ANY($1::text[])", [removed]);
  });
  return { embedded: changed.length, unchanged: chunks.length - changed.length, deleted: removed.length };
}

export async function searchChunks(db: Db, question: string, k = 5, embedTexts = embed): Promise<SearchHit[]> {
  const [vector] = await embedTexts([question], "query");
  const { rows } = await db.query<SearchHit>(
    `SELECT id, source, headings, page, content AS text, 1 - (embedding <=> $1::vector) AS score
     FROM chunks
     WHERE model = $2
     ORDER BY embedding <=> $1::vector
     LIMIT $3`,
    [JSON.stringify(vector), EMBED_MODEL, k],
  );
  return rows;
}
