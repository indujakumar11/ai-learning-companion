// src/lib/embed.ts - the one file that turns text into vectors.
import { errorFromStatus, LlmError, toLlmError } from "./llm-error";
import type { Vector } from "./vector";

const HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434";
export const EMBED_MODEL = process.env.EMBED_MODEL ?? "embeddinggemma";
const BATCH = 64;

// EmbeddingGemma was trained with these labels in front of the text. Other models use other labels, or none.
const LABELS = { document: "title: none | text: ", query: "task: search result | query: " };
export type TextKind = keyof typeof LABELS;

async function embedBatch(input: string[]): Promise<Vector[]> {
  try {
    const response = await fetch(`${HOST}/api/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: EMBED_MODEL, input, truncate: false }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw errorFromStatus(response.status, await response.text());
    const { embeddings } = (await response.json()) as { embeddings: Vector[] };
    if (embeddings.length !== input.length) throw new LlmError("failed", "Some vectors are missing");
    return embeddings;
  } catch (error) {
    throw toLlmError(error);
  }
}

/** Documents are what you store and search in. A query is what someone types. */
export async function embed(texts: string[], kind: TextKind): Promise<Vector[]> {
  const label = EMBED_MODEL.startsWith("embeddinggemma") ? LABELS[kind] : "";
  const vectors: Vector[] = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    vectors.push(...(await embedBatch(texts.slice(i, i + BATCH).map((text) => label + text))));
  }
  return vectors;
}
