// tests/model.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ChatRequest } from "../src/lib/chat-schema";

test("only models on the list are accepted", () => {
  const messages = [{ role: "user", content: "hi" }];
  assert.equal(ChatRequest.safeParse({ messages, model: "llama3.2:3b" }).success, true);
  assert.equal(ChatRequest.safeParse({ messages, model: "huge-model:900b" }).success, false);
  assert.equal(ChatRequest.parse({ messages }).model, "qwen3:8b", "the first model is the default");
});
