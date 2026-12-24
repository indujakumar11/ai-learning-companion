// src/lib/models.ts - the only models a visitor may choose.
export const MODELS = ["qwen3:8b", "llama3.2:3b"] as const;
export type Model = (typeof MODELS)[number];
