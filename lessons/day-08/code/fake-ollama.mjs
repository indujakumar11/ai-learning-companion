// scripts/fake-ollama.mjs - a stand-in for Ollama. It is NOT a model.
//   /api/embed  turns SPELLING into numbers. It compares letters and knows nothing about meaning.
//   /api/chat   copies the source sentence that shares the most words with the question (from Day 11).
// Put one of these words in a question to cause a problem on purpose:
//   BADCITE (cites a source that doesn't exist)  NOCITE (forgets to cite)  BUSY  CRASH
import { createServer } from "node:http";

const SIZE = 768; // the same length as EmbeddingGemma's vectors
const SMALL_WORDS = new Set("a an and are as be can do does for how i if in is it my of on or the to we what when which who with you your".split(" "));
const wordsIn = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((word) => !SMALL_WORDS.has(word));

function place(text) {
  let hash = 2166136261;
  for (const letter of text) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  return (hash >>> 0) % SIZE;
}

// Count whole words, and every group of three letters, so "refund" and "refunds" look alike.
function fakeVector(text) {
  const vector = new Array(SIZE).fill(0);
  for (const word of wordsIn(text)) {
    vector[place(`word:${word}`)] += 2;
    const padded = `#${word}#`;
    for (let i = 0; i + 3 <= padded.length; i++) vector[place(padded.slice(i, i + 3))] += 1;
  }
  const length = Math.hypot(...vector) || 1;
  return vector.map((x) => x / length);
}

function fakeAnswer(message) {
  const question = message.split("Question:").at(-1);
  const asked = new Set(wordsIn(question));
  let best = { shared: 0, text: "I don't know based on the provided documents." };
  for (const [, number, body] of message.matchAll(/<source number="(\d+)"[^>]*>\n([\s\S]*?)\n<\/source>/g)) {
    for (const sentence of body.split(/(?<=[.!?])\s+/)) {
      const shared = new Set(wordsIn(sentence).filter((word) => asked.has(word))).size;
      if (shared > best.shared) best = { shared, text: `${sentence.trim()} [${number}]` };
    }
  }
  if (question.includes("BADCITE")) return `${best.text} [9]`;
  if (question.includes("NOCITE")) return best.text.replace(/ \[\d+\]$/, "");
  return best.text;
}

createServer(async (request, response) => {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  const reply = (status, data) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(data));
  };

  if (request.url === "/api/embed") {
    const texts = [body.input].flat();
    console.log(`/api/embed  ${texts.length} text(s)`);
    return reply(200, { model: body.model, embeddings: texts.map(fakeVector) });
  }

  const last = body.messages?.at(-1)?.content ?? "";
  console.log(`/api/chat   ${last.length} characters`);
  if (last.includes("BUSY")) return reply(503, { error: "server busy, please try again" });
  if (last.includes("CRASH")) return reply(500, { error: "the model runner stopped" });
  const content = fakeAnswer(last);
  reply(200, {
    message: { role: "assistant", content },
    done: true,
    done_reason: "stop",
    prompt_eval_count: Math.ceil(raw.length / 4),
    eval_count: Math.ceil(content.length / 4),
  });
}).listen(4010, "127.0.0.1", () => console.log("Fake Ollama on http://localhost:4010 (not a real model)"));
