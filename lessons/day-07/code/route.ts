// src/app/api/chat/route.ts - the finished route.
import { ChatRequest } from "@/lib/chat-schema";
import { encodeEvent, type ChatEvent } from "@/lib/events";
import { trimHistory } from "@/lib/history";
import { budget, limiter } from "@/lib/limits";
import { chatStream, MAX_OUTPUT_TOKENS } from "@/lib/llm";
import { LlmError, toSafeError } from "@/lib/llm-error";
import { withRetry } from "@/lib/retry";

const MAX_BODY_CHARS = 100_000;
const canRetry = (error: unknown) => error instanceof LlmError && ["busy", "failed"].includes(error.kind);

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) {
    return Response.json({ error: "That request is too large." }, { status: 413 });
  }

  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
    // body stays null, so the check below refuses it
  }
  const checked = ChatRequest.safeParse(body);
  if (!checked.success) {
    return Response.json({ error: "The request was not in the expected shape." }, { status: 400 });
  }

  const messages = trimHistory(checked.data.messages);

  // Cheap checks first. Neither of these touches the model.
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const wait = limiter.secondsToWait(visitor);
  if (wait > 0) {
    return Response.json(
      { error: `You are sending messages too fast. Try again in ${wait} seconds.` },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }
  const guess = Math.ceil(messages.reduce((sum, m) => sum + m.content.length, 0) / 2.5); // tokens we are about to send
  if (!budget.hasRoomFor(guess + MAX_OUTPUT_TOKENS)) {
    return Response.json({ error: "This app has reached its limit for today. Please come back tomorrow." }, { status: 503 });
  }

  const stop = new AbortController();
  request.signal.addEventListener("abort", () => stop.abort());

  // Phase 1: wait for the first piece. Nobody has seen any text yet, so a retry is safe.
  const start = async () => {
    const pieces = chatStream(messages, stop.signal);
    return { pieces, first: await pieces.next() };
  };
  let started: Awaited<ReturnType<typeof start>>;
  try {
    started = await withRetry(start, { shouldRetry: (error) => canRetry(error) && !stop.signal.aborted });
  } catch (error) {
    if (stop.signal.aborted) return new Response(null, { status: 499 });
    console.error("[chat]", error);
    const safe = toSafeError(error);
    return Response.json({ error: safe.message }, { status: safe.status });
  }

  // Phase 2: the status is already 200, so a failure becomes an event in the stream.
  const { pieces, first } = started;
  async function* events(): AsyncGenerator<ChatEvent> {
    let used = guess; // replaced by the real count if the answer finishes
    const count = (event: ChatEvent) => {
      if (event.type === "text") used += 1; // roughly one token for each piece
      if (event.type === "done") used = event.tokensIn + event.tokensOut;
      return event;
    };
    try {
      if (!first.done) yield count(first.value);
      for await (const event of pieces) yield count(event);
    } catch (error) {
      if (stop.signal.aborted) return;
      console.error("[chat] while streaming", error);
      yield { type: "error", message: toSafeError(error).message };
    } finally {
      budget.record(used); // stopped and failed answers count too
    }
  }

  const source = events();
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await source.next();
      if (done) controller.close();
      else controller.enqueue(encoder.encode(encodeEvent(value)));
    },
    async cancel() {
      stop.abort(); // the browser went away, so stop the model too
      await source.return(undefined); // runs the "finally" above
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no", // asks nginx-style proxies not to hold pieces back
    },
  });
}
