// src/lib/hybrid.ts - search by meaning and by words, then merge the two lists.
import { textForEmbedding } from "./chunk";
import type { Db } from "./db";
import { embed } from "./embed";
import { fuse } from "./fuse";
import { coverage, keywordSearch } from "./keyword";
import { searchChunks, type Scope, type SearchHit } from "./store";

export type HybridHit = SearchHit & { coverage: number };

const MAX_CHUNKS = 2000; // enough for a few long documents
const CANDIDATES = 20;

export async function hybridSearch(db: Db, scope: Scope, question: string, k = 5, embedTexts = embed): Promise<HybridHit[]> {
  // Fetch everything this person may read, closest meaning first. The keyword search uses the same rows.
  const byMeaning = await searchChunks(db, scope, question, MAX_CHUNKS, embedTexts);
  const byWords = keywordSearch(question, byMeaning.map((hit) => ({ id: hit.id, text: textForEmbedding(hit) })));

  const byId = new Map(byMeaning.map((hit) => [hit.id, hit]));
  return fuse([byMeaning.slice(0, CANDIDATES), byWords.slice(0, CANDIDATES)])
    .slice(0, k)
    .map((id) => byId.get(id)!)
    .map((hit) => ({ ...hit, coverage: coverage(question, textForEmbedding(hit)) }));
}

const MIN_SCORE = Number(process.env.MIN_SCORE ?? 0.2);
const MIN_COVERAGE = 0.6;

/** Close in meaning, or sharing most of the question's words. */
export const isRelevant = (hit: HybridHit) => hit.score >= MIN_SCORE || hit.coverage >= MIN_COVERAGE;
