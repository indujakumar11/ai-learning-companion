// src/lib/documents.ts - what is in the database, and how to take it out.
import type { Db } from "./db";

export async function listDocuments(db: Db) {
  const { rows } = await db.query<{ source: string; chunks: number }>(
    "SELECT source, count(*)::int AS chunks FROM chunks GROUP BY source ORDER BY source",
  );
  return rows;
}

/** Returns false if there was nothing to remove. */
export async function removeDocument(db: Db, source: string) {
  const { rows } = await db.query("DELETE FROM chunks WHERE source = $1 RETURNING id", [source]);
  return rows.length > 0;
}
