// src/lib/citation-parts.ts - split an answer into text and source numbers, so React can draw each one.
export type CitationPart = { type: "text"; text: string } | { type: "source"; number: number };

export function citationParts(answer: string): CitationPart[] {
  return answer
    .split(/(\[\d+\])/) // the brackets around the pattern keep the [1] in the result
    .filter(Boolean)
    .map((part) => {
      const number = part.match(/^\[(\d+)\]$/)?.[1];
      return number ? { type: "source", number: Number(number) } : { type: "text", text: part };
    });
}
