// src/lib/db.ts - open the database, and create the table the first time.
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";

const SCHEMA = `
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS chunks (
  id        text PRIMARY KEY,
  source    text NOT NULL,
  headings  text[] NOT NULL,
  page      integer,
  content   text NOT NULL,
  hash      text NOT NULL,        -- changes when the text or the model changes
  model     text NOT NULL,        -- which model made the vector
  embedding vector(768) NOT NULL  -- must match the length of the model's vectors
);`;

export type Db = Pick<PGlite, "query" | "transaction">;

/** A folder keeps the data. Without one, the database lives in memory, which is handy for tests. */
export async function openDb(folder?: string) {
  if (folder) mkdirSync(folder, { recursive: true });
  const db = await PGlite.create({ dataDir: folder, extensions: { vector } });
  await db.exec(SCHEMA);
  return db;
}
