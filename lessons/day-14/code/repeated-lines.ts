// src/lib/repeated-lines.ts - remove headers and footers, which repeat on every page.
const shape = (line: string) => line.trim().replace(/\d+/g, "#"); // "Page 2" and "Page 3" look the same

export function dropRepeatedLines(pages: string[]) {
  const seenOn = new Map<string, number>();
  for (const page of pages) {
    for (const line of new Set(page.split("\n").map(shape))) seenOn.set(line, (seenOn.get(line) ?? 0) + 1);
  }
  const repeated = (line: string) => shape(line) !== "" && pages.length >= 3 && seenOn.get(shape(line))! > pages.length / 2;
  return pages.map((page) => page.split("\n").filter((line) => !repeated(line)).join("\n"));
}
