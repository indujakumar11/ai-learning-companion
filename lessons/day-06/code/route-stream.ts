// src/app/api/chat/route.ts - now the answer is streamed.
import { ChatRequest } from "@/lib/chat-schema";
import { encodeEvent, type ChatEvent } from "@/lib/events";
import { chatStream } from "@/lib/llm";
import { toSafeError } from "@/lib/llm-error";

export async function POST(request: Request) {
  const checked = ChatRequest.safeParse(await request.json().catch(() => null));
  if (!checked.success) {
    return Response.json({ error: "The request was not in the expected shape." }, { status: 400 });
  }

  const stop = new AbortController();
  request.signal.addEventListener("abort", () => stop.abort());

  // Phase 1: wait for the first piece. A failure here can still have a real status code.
  const pieces = chatStream(checked.data.messages, stop.signal);
  let first: IteratorResult<ChatEvent>;
  try {
    first = await pieces.next();
  } catch (error) {
    if (stop.signal.aborted) return new Response(null, { status: 499 });
    console.error("[chat]", error);
    const safe = toSafeError(error);
    return Response.json({ error: safe.message }, { status: safe.status });
  }

  // Phase 2: the status is already 200, so a failure becomes an event in the stream.
  async function* events(): AsyncGenerator<ChatEvent> {
    try {
      if (!first.done) yield first.value;
      yield* pieces;
    } catch (error) {
      if (stop.signal.aborted) return;
      console.error("[chat] while streaming", error);
      yield { type: "error", message: toSafeError(error).message };
    }
  }

  const source = events();
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await source.next();
      if (done) controller.close();
      else controller.enqueue(encoder.encode(encodeEvent(value)));
    },
    cancel() {
      stop.abort(); // the browser went away, so stop the model too
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no", // asks nginx-style proxies not to hold pieces back
    },
  });
}
