// src/lib/store.ts - save chunks with their vectors, and search them. New today: every call needs an owner.
import { createHash } from "node:crypto";
import { textForEmbedding, type Chunk } from "./chunk";
import type { Db } from "./db";
import { embed, EMBED_MODEL } from "./embed";

export type SearchHit = Chunk & { score: number };

const hashOf = (chunk: Chunk) => createHash("sha256").update(`${EMBED_MODEL}\n${textForEmbedding(chunk)}`).digest("hex");

/** Make the database match the document. Only new or changed chunks are embedded. */
export async function saveDocument(db: Db, ownerId: string, source: string, chunks: Chunk[], embedTexts = embed) {
  const { rows } = await db.query<{ id: string; hash: string }>(
    "SELECT id, hash FROM chunks WHERE owner_id = $1 AND source = $2",
    [ownerId, source],
  );
  const stored = new Map(rows.map((row) => [row.id, row.hash]));
  const changed = chunks.filter((chunk) => stored.get(chunk.id) !== hashOf(chunk));
  const removed = [...stored.keys()].filter((id) => !chunks.some((chunk) => chunk.id === id));

  // The slow part comes first, so the transaction below is short.
  const vectors = await embedTexts(changed.map(textForEmbedding), "document");

  await db.transaction(async (tx) => {
    for (const [i, chunk] of changed.entries()) {
      await tx.query(
        `INSERT INTO chunks (owner_id, id, source, headings, page, content, hash, model, embedding)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::vector)
         ON CONFLICT (owner_id, id) DO UPDATE SET
           headings = EXCLUDED.headings, page = EXCLUDED.page, content = EXCLUDED.content,
           hash = EXCLUDED.hash, model = EXCLUDED.model, embedding = EXCLUDED.embedding`,
        [ownerId, chunk.id, source, chunk.headings, chunk.page, chunk.text, hashOf(chunk), EMBED_MODEL, JSON.stringify(vectors[i])],
      );
    }
    await tx.query("DELETE FROM chunks WHERE owner_id = $1 AND id = ANY($2::text[])", [ownerId, removed]);
  });
  return { embedded: changed.length, unchanged: chunks.length - changed.length, deleted: removed.length };
}

/** ownerId comes from your server, never from the visitor or the model. source is an optional extra filter. */
export type Scope = { ownerId: string; source?: string };

export async function searchChunks(db: Db, scope: Scope, question: string, k = 5, embedTexts = embed): Promise<SearchHit[]> {
  const [vector] = await embedTexts([question], "query");
  const { rows } = await db.query<SearchHit>(
    `SELECT id, source, headings, page, content AS text, 1 - (embedding <=> $1::vector) AS score
     FROM chunks
     WHERE owner_id = $2 AND model = $3 AND ($4::text IS NULL OR source = $4)
     ORDER BY embedding <=> $1::vector
     LIMIT $5`,
    [JSON.stringify(vector), scope.ownerId, EMBED_MODEL, scope.source ?? null, k],
  );
  return rows;
}
