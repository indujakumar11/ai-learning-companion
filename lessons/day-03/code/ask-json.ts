// ask-json.ts - ask for JSON, check it, and give the model one more chance if it is wrong.
import { z } from "zod";
import type { Message, Reply } from "./llm";

type Ask = (messages: Message[], options: { temperature: number; maxTokens: number; format: object }) => Promise<Reply>;

export async function askForJson<S extends z.ZodType>(
  ask: Ask,
  schema: S,
  messages: Message[],
  maxAttempts = 2,
): Promise<z.infer<S>> {
  const { $schema, ...format } = z.toJSONSchema(schema);
  const history = [...messages];
  let problem = "";

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const reply = await ask(history, { temperature: 0, maxTokens: 500, format });
    if (reply.doneReason === "length") {
      throw new Error("The reply was cut off. Raise maxTokens or ask for less.");
    }

    problem = "";
    let value: unknown;
    try {
      value = JSON.parse(reply.text);
    } catch {
      problem = "The reply was not valid JSON.";
    }
    if (!problem) {
      const result = schema.safeParse(value);
      if (result.success) return result.data;
      problem = z.prettifyError(result.error);
    }

    history.push(
      { role: "assistant", content: reply.text },
      { role: "user", content: `That did not match the required format:\n${problem}\nSend the corrected JSON only.` },
    );
  }
  throw new Error(`No valid reply after ${maxAttempts} attempts. Last problem:\n${problem}`);
}
