// src/lib/loop.ts - the tool loop. New: a guard may refuse a call, and each step knows its turn.
import type { Chat, Message } from "./chat";
import { runTool, toolSpecs, type Tool } from "./tools";

export type Step = { turn: number; tool: string; input: unknown; ok: boolean; result: string };
export type LoopResult = { status: "done" | "too_many_turns" | "cut_off"; text: string; turns: number; steps: Step[] };

/** Returns a reason to refuse this call, or null. `earlier` holds the steps of the turns before this one. */
export type Guard = (tool: string, input: unknown, earlier: Step[]) => string | null;

export async function runLoop(system: string, question: string, tools: Tool[], chat: Chat, maxTurns = 5, guard: Guard = () => null): Promise<LoopResult> {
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
    const earlier = [...steps];
    for (const { function: call } of calls) {
      const refused = guard(call.name, call.arguments, earlier);
      const { ok, text } = refused ? { ok: false, text: `Error: ${refused}` } : await runTool(tools, call.name, call.arguments);
      steps.push({ turn, tool: call.name, input: call.arguments, ok, result: text });
      messages.push({ role: "tool", tool_name: call.name, content: text }); // one result for every call
    }
  }
  return { status: "too_many_turns", text: "", turns: maxTurns, steps };
}
