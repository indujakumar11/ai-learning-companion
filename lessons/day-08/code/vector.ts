// src/lib/vector.ts - how alike are two vectors?
export type Vector = number[];

/** Multiply number by number, and add everything up. */
export function dot(a: Vector, b: Vector) {
  if (a.length !== b.length) throw new Error(`Different lengths: ${a.length} and ${b.length}`);
  return a.reduce((sum, x, i) => sum + x * b[i], 0);
}

/** 1 = same direction, 0 = nothing in common, -1 = opposite. */
export function cosine(a: Vector, b: Vector) {
  const lengths = Math.sqrt(dot(a, a)) * Math.sqrt(dot(b, b));
  return lengths === 0 ? 0 : dot(a, b) / lengths;
}

/** Score every item, put the best first, keep k. */
export function nearest<T extends { vector: Vector }>(query: Vector, items: T[], k: number) {
  return items
    .map((item) => ({ item, score: cosine(query, item.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
