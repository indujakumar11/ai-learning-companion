// src/lib/pdf.ts - check an upload, read its text, and cut it page by page.
import { extractText, getDocumentProxy } from "unpdf";
import { splitText, type Chunk } from "./chunk";

export const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PAGES = 200;

/** The message is safe to show to the visitor. */
export class UploadError extends Error {}

export async function readPages(bytes: Uint8Array): Promise<string[]> {
  if (bytes.length > MAX_BYTES) throw new UploadError("The file is too large. The limit is 10 MB.");
  const start = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  if (!start.includes("%PDF-")) throw new UploadError("That file is not a PDF.");

  const pdf = await getDocumentProxy(new Uint8Array(bytes)).catch(() => {
    throw new UploadError("That PDF could not be read. It may be damaged or need a password.");
  });
  try {
    if (pdf.numPages > MAX_PAGES) throw new UploadError(`Too many pages. The limit is ${MAX_PAGES}.`);
    const { text } = await extractText(pdf, { mergePages: false }); // one text per page
    if (text.join("").trim().length < 20) {
      throw new UploadError("No text found. This may be a scan, which is a picture of text.");
    }
    return text;
  } finally {
    await pdf.loadingTask.destroy();
  }
}

/** PDFs break lines in the middle of sentences, and even inside words. */
export function tidy(text: string) {
  return text
    .replace(/-\n(?=[a-z])/g, "") // "encryp-\ntion" becomes "encryption"
    .replace(/(?<!\n)\n(?!\n)/g, " ") // a single line break becomes a space, a blank line stays
    .replace(/[ \t]+/g, " ");
}

/** A chunk never crosses a page. That is what makes "page 3" true. */
export function chunkPages(pages: string[], source: string): Chunk[] {
  return pages
    .flatMap((text, i) => splitText(tidy(text)).map((part) => ({ page: i + 1, text: part })))
    .map((part, i) => ({ id: `${source}#${i}`, source, headings: [], ...part }));
}
