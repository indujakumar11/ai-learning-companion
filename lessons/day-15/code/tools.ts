// src/lib/tools.ts - describe a tool once, and run it safely.
import { z } from "zod";
import type { ToolSpec } from "./chat";

export type Tool = {
  name: string;
  description: string; // the model reads this to decide WHEN to use the tool
  schema: z.ZodType;
  run: (input: unknown) => unknown;
};

/** Lets TypeScript check that run() fits the schema. */
export function defineTool<S extends z.ZodType>(tool: Omit<Tool, "schema" | "run"> & { schema: S; run: (input: z.infer<S>) => unknown }) {
  return tool as Tool;
}

/** The form that Ollama expects. */
export function toolSpecs(tools: Tool[]): ToolSpec[] {
  return tools.map(({ name, description, schema }) => ({
    type: "function",
    function: { name, description, parameters: z.toJSONSchema(schema) },
  }));
}

const MAX_RESULT = 4000; // the result goes back into the prompt

export type ToolResult = { ok: boolean; text: string };
const failed = (text: string): ToolResult => ({ ok: false, text: `Error: ${text}` });

/** Never throws. The model gets a clear sentence for every problem, so it can try again. */
export async function runTool(tools: Tool[], name: string, input: unknown): Promise<ToolResult> {
  const tool = tools.find((candidate) => candidate.name === name);
  if (!tool) return failed(`there is no tool called "${name}". You can use: ${tools.map((t) => t.name).join(", ")}.`);

  const checked = tool.schema.safeParse(input); // written by a model, so not to be trusted
  if (!checked.success) {
    const problems = checked.error.issues.map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`);
    return failed(`wrong input. ${problems.join("; ")}. Correct it and call the tool again.`);
  }

  try {
    const text = JSON.stringify(await tool.run(checked.data)) ?? "null";
    return { ok: true, text: text.length > MAX_RESULT ? `${text.slice(0, MAX_RESULT)} [cut: too long]` : text };
  } catch (error) {
    console.error(`[tool ${name}]`, error); // the details are for you
    return failed("the tool stopped working. Tell the customer that you could not look this up."); // not for the model
  }
}
