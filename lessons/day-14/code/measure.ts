// src/lib/measure.ts - did the right text come back, and if not, where was it lost?
import { textForEmbedding } from "./chunk";
import type { HybridHit } from "./hybrid";

/** needs: words copied from the document. The right chunks are the ones that contain them. */
export type EvalCase = { id: string; kind: string; question: string; needs: string[] };

const squash = (text: string) => text.replace(/\s+/g, " ").toLowerCase();
const contains = (text: string, need: string) => squash(text).includes(squash(need));

/** What share of the needed texts is in these chunks? 1 = all of them. */
export function recall(texts: string[], needs: string[]) {
  return needs.filter((need) => texts.some((text) => contains(text, need))).length / needs.length;
}

/** 1 for first place, 1/2 for second, 1/3 for third, 0 for never. */
export function reciprocalRank(texts: string[], needs: string[]) {
  const i = texts.findIndex((text) => needs.some((need) => contains(text, need)));
  return i === -1 ? 0 : 1 / (i + 1);
}

export const average = (numbers: number[]) => numbers.reduce((sum, n) => sum + n, 0) / (numbers.length || 1);

/** Name the first stage that lost the text. hits must hold EVERY chunk, best first. */
export function diagnose(hits: HybridHit[], need: string, isRelevant: (hit: HybridHit) => boolean, maxSources = 3) {
  const place = hits.findIndex((hit) => contains(textForEmbedding(hit), need));
  if (place === -1) return "NOT IN THE INDEX";
  const hit = hits[place];
  const numbers = `place ${place + 1}, score ${hit.score.toFixed(3)}, coverage ${hit.coverage.toFixed(2)}`;
  if (!isRelevant(hit)) return `STOPPED BY THE GATE (${numbers})`;
  const before = hits.slice(0, place).filter(isRelevant).length;
  return before >= maxSources ? `RANKED TOO LOW (${numbers})` : `IN THE PROMPT (${numbers})`;
}

/** Every number that fell by more than a small wobble. */
export function gotWorse(now: Record<string, number>, before: Record<string, number>, wobble = 0.02) {
  return Object.keys(before).filter((name) => !(now[name] >= before[name] - wobble));
}
