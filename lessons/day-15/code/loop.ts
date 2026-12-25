// src/lib/loop.ts - ask the model, run the tools it asks for, send back the results, repeat.
import type { Chat, Message } from "./chat";
import { runTool, toolSpecs, type Tool } from "./tools";

export type Step = { tool: string; input: unknown; ok: boolean; result: string };
export type LoopResult = { status: "done" | "too_many_turns" | "cut_off"; text: string; turns: number; steps: Step[] };

export async function runLoop(system: string, question: string, tools: Tool[], chat: Chat, maxTurns = 5): Promise<LoopResult> {
  const messages: Message[] = [
    { role: "system", content: system },
    { role: "user", content: question },
  ];
  const steps: Step[] = [];

  for (let turn = 1; turn <= maxTurns; turn++) {
    const { message, cut } = await chat({ messages, tools: toolSpecs(tools) });
    const calls = message.tool_calls ?? [];

    // A reply that was cut off may contain half a tool call. Never run it.
    if (cut) return { status: "cut_off", text: "", turns: turn, steps };
    if (calls.length === 0) return { status: "done", text: message.content, turns: turn, steps };

    messages.push(message); // the model must see its own request again
    for (const { function: call } of calls) {
      const { ok, text } = await runTool(tools, call.name, call.arguments);
      steps.push({ tool: call.name, input: call.arguments, ok, result: text });
      messages.push({ role: "tool", tool_name: call.name, content: text }); // one result for every call
    }
  }
  return { status: "too_many_turns", text: "", turns: maxTurns, steps };
}
