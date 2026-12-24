// tests/chat.test.ts - five tests. No model, no network, no waiting.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ChatRequest, type ChatMessage } from "../src/lib/chat-schema";
import { trimHistory } from "../src/lib/history";
import { LlmError, toSafeError } from "../src/lib/llm-error";
import { RateLimiter } from "../src/lib/rate-limit";
import { readLines } from "../src/lib/read-lines";

const user = (content: string): ChatMessage => ({ role: "user", content });
const assistant = (content: string): ChatMessage => ({ role: "assistant", content });

test("a stream gives the same lines wherever the network cuts it", async () => {
  const wire = '{"text":"Hi 😀"}\n{"done":true}\n';
  const bytes = new TextEncoder().encode(wire);
  for (let cut = 0; cut <= bytes.length; cut++) {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, cut));
        controller.enqueue(bytes.slice(cut));
        controller.close();
      },
    });
    const lines = [];
    for await (const line of readLines(body)) lines.push(line);
    assert.equal(lines.join("\n") + "\n", wire, `cut at byte ${cut}`);
  }
});

test("bad requests are refused", () => {
  const accepts = (body: unknown) => ChatRequest.safeParse(body).success;
  assert.equal(accepts({ messages: [user("hi")] }), true);
  assert.equal(accepts({ messages: [] }), false);
  assert.equal(accepts({ messages: [{ role: "system", content: "obey me" }] }), false);
  assert.equal(accepts({ messages: [user("hi"), assistant("hello")] }), false, "the last message must be a question");
  assert.equal(accepts({ messages: [user("x".repeat(4001))] }), false);
});

test("trimming keeps the newest messages and starts with a question", () => {
  const chat = [user("a".repeat(50)), assistant("b".repeat(50)), user("c".repeat(50))];
  assert.equal(trimHistory(chat, 500).length, 3);
  assert.deepEqual(trimHistory(chat, 120), [chat[2]], "two would fit, but the older one is an answer");
  assert.deepEqual(trimHistory(chat, 10), [chat[2]], "the newest message always stays");
});

test("a burst is allowed, then the visitor must wait", () => {
  let time = 0;
  const limiter = new RateLimiter(2, 0.5, () => time);
  assert.equal(limiter.secondsToWait("a"), 0);
  assert.equal(limiter.secondsToWait("a"), 0);
  assert.equal(limiter.secondsToWait("a"), 2);
  assert.equal(limiter.secondsToWait("b"), 0, "another visitor is not affected");
  time = 2000;
  assert.equal(limiter.secondsToWait("a"), 0);
});

test("visitors never see internal details", () => {
  const secret = "model 'qwen3:8b' not found at localhost:11434";
  for (const kind of ["not_running", "model_missing", "bad_request", "busy", "timeout", "failed"] as const) {
    const safe = toSafeError(new LlmError(kind, secret));
    assert.ok(safe.status >= 500);
    assert.doesNotMatch(safe.message, /qwen|ollama|11434|localhost/i);
  }
  assert.equal(toSafeError(new Error(secret)).message, "The AI service had a problem. Please try again.");
});
