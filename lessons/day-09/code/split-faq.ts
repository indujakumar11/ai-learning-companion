// src/lib/split-faq.ts - one question and its answer make one chunk.
import type { Chunk } from "./chunk";

export function chunkFaq(text: string, source: string): Chunk[] {
  return text
    .replaceAll("\r\n", "\n")
    .split(/^(?=Q: )/m) // cut in front of every line that starts with "Q: "
    .map((part) => part.trim())
    .filter((part) => part.startsWith("Q: "))
    .map((part, i) => {
      const question = part.split("\n")[0].slice(3).trim();
      return { id: `${source}#${i}`, source, headings: [question], page: null, text: part };
    });
}
