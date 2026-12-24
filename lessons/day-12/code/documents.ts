// src/lib/documents.ts - what is in the database, and how to take it out. New today: the owner.
import type { Db } from "./db";

export async function listDocuments(db: Db, ownerId: string) {
  const { rows } = await db.query<{ source: string; pages: number | null; chunks: number }>(
    `SELECT source, max(page) AS pages, count(*)::int AS chunks
     FROM chunks WHERE owner_id = $1 GROUP BY source ORDER BY source`,
    [ownerId],
  );
  return rows;
}

/** Returns false if this person has no such document. */
export async function removeDocument(db: Db, ownerId: string, source: string) {
  const { rows } = await db.query("DELETE FROM chunks WHERE owner_id = $1 AND source = $2 RETURNING id", [ownerId, source]);
  return rows.length > 0;
}
