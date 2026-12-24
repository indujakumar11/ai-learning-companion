// src/app/api/chat/route.ts - the only door between the browser and the model.
import { ChatRequest } from "@/lib/chat-schema";
import { chat } from "@/lib/llm";
import { toSafeError } from "@/lib/llm-error";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The request was not valid JSON." }, { status: 400 });
  }

  const checked = ChatRequest.safeParse(body);
  if (!checked.success) {
    return Response.json({ error: "The request was not in the expected shape." }, { status: 400 });
  }

  try {
    const reply = await chat(checked.data.messages, request.signal);
    return Response.json({ reply: reply.text, cutOff: reply.cutOff });
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 }); // the visitor left
    console.error("[chat]", error); // the details stay on the server
    const safe = toSafeError(error);
    return Response.json({ error: safe.message }, { status: safe.status });
  }
}
