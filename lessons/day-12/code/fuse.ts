// src/lib/fuse.ts - merge ranked lists by position, not by score.
export function fuse(lists: { id: string }[][], k = 60) {
  const points = new Map<string, number>();
  for (const list of lists) {
    list.forEach(({ id }, i) => points.set(id, (points.get(id) ?? 0) + 1 / (k + i + 1)));
  }
  return [...points].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id);
}
