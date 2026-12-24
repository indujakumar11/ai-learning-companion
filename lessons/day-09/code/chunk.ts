// src/lib/chunk.ts - cut a document into pieces that make sense on their own.
export type Chunk = {
  id: string; // "handbook.md#3", the same every time you cut the same document
  source: string; // the file it came from
  headings: string[]; // the path to it, such as ["Billing", "Refunds"]
  page: number | null; // for PDFs, from Day 13
  text: string;
};

const MAX_CHARS = 800;
const OVERLAP = 100;

/** Prefer whole paragraphs. Cut a long one after a sentence, and a giant sentence anywhere. */
function pieces(text: string, max: number) {
  const fits = (part: string) => part.length <= max;
  return text
    .split(/(?<=\n\n)/)
    .flatMap((paragraph) => (fits(paragraph) ? [paragraph] : paragraph.split(/(?<=[.!?]\s)/)))
    .flatMap((sentence) => (fits(sentence) ? [sentence] : (sentence.match(new RegExp(`[^]{1,${max}}`, "g")) ?? [])));
}

/** Fill each chunk with as many whole pieces as fit. */
export function splitText(text: string, max = MAX_CHARS, overlap = OVERLAP): string[] {
  const chunks: string[] = [];
  let current: string[] = [];
  for (const piece of pieces(text, max)) {
    if (current.length > 0 && current.join("").length + piece.length > max) {
      chunks.push(current.join(""));
      const last = current[current.length - 1];
      current = last.length <= overlap && last.length + piece.length <= max ? [last] : []; // repeat a short ending
    }
    current.push(piece);
  }
  if (current.length > 0) chunks.push(current.join(""));
  return chunks.map((chunk) => chunk.trim()).filter(Boolean);
}

export function chunkMarkdown(markdown: string, source: string, max = MAX_CHARS): Chunk[] {
  const sections: { headings: string[]; text: string }[] = [{ headings: [], text: "" }];
  let path: { depth: number; title: string }[] = [];
  let insideCode = false;

  for (const line of markdown.replaceAll("\r\n", "\n").split("\n")) {
    if (line.startsWith("```")) insideCode = !insideCode;
    const heading = insideCode ? null : line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const depth = heading[1].length;
      path = [...path.filter((parent) => parent.depth < depth), { depth, title: heading[2].trim() }];
      sections.push({ headings: path.map((part) => part.title), text: "" });
    } else {
      sections[sections.length - 1].text += `${line}\n`;
    }
  }

  return sections
    .flatMap(({ headings, text }) => splitText(text, max).map((part) => ({ headings, text: part })))
    .map((part, i) => ({ id: `${source}#${i}`, source, page: null, ...part }));
}

/** Search needs to know what "it" is, so put the headings in front. */
export function textForEmbedding(chunk: Chunk) {
  return [chunk.headings.join(" > "), chunk.text].filter(Boolean).join("\n");
}
