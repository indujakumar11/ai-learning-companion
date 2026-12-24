// src/lib/translate-schema.ts
import { z } from "zod";

export const TranslateRequest = z.strictObject({
  text: z.string().trim().min(1).max(1000),
  language: z.enum(["Hindi", "Tamil", "French"]),
});
