// scripts/fake-ollama.mjs - a stand-in for Ollama. It is NOT a model: it repeats your message.
// Put one of these words in a message to cause a problem on purpose:
//   BUSY  CRASH  NOMODEL  MIDWAY (fails after two words)  FLAKY (fails twice, then works)
//   LONG (200 words)  CODE  HTML
import { createServer } from "node:http";

let flaky = 0;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function textFor(message) {
  if (message.includes("LONG")) return Array.from({ length: 200 }, (_, i) => `word${i + 1}`).join(" ");
  if (message.includes("CODE")) return "Here is code:\n```ts\nconst answer = 42;\n```\nThat is `answer`.";
  if (message.includes("HTML")) return "<img src=x onerror=alert(1)> is only text.";
  return `You said: ${message}`;
}

const server = createServer(async (request, response) => {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  const last = body.messages?.at(-1)?.content ?? "";
  console.log(request.url, JSON.stringify(last.slice(0, 50)));

  const fail = (status, error) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error }));
  };
  if (last.includes("BUSY")) return fail(503, "server busy, please try again");
  if (last.includes("CRASH")) return fail(500, "the model runner stopped");
  if (last.includes("NOMODEL")) return fail(404, `model '${body.model}' not found`);
  if (last.includes("FLAKY") && ++flaky % 3 !== 0) return fail(503, "server busy, please try again");

  const openAi = request.url === "/v1/chat/completions"; // the address the AI SDK uses on Day 5
  const words = textFor(last).split(/(?<=\s)/);
  const counts = { prompt_eval_count: Math.ceil(raw.length / 4), eval_count: words.length };

  if (!openAi && body.stream === false) {
    await wait(600);
    response.writeHead(200, { "Content-Type": "application/json" });
    const message = { role: "assistant", content: words.join("") };
    return response.end(JSON.stringify({ message, done: true, done_reason: "stop", ...counts }));
  }

  const send = (data) => response.write(openAi ? `data: ${JSON.stringify(data)}\n\n` : `${JSON.stringify(data)}\n`);
  const piece = (content, finish) =>
    openAi
      ? { id: "fake", choices: [{ index: 0, delta: { content }, finish_reason: finish ? "stop" : null }] }
      : { message: { role: "assistant", content }, done: finish, ...(finish && { done_reason: "stop", ...counts }) };

  response.writeHead(200, { "Content-Type": openAi ? "text/event-stream" : "application/x-ndjson" });
  await wait(300);
  for (const [i, word] of words.entries()) {
    if (response.destroyed) return console.log(`  stopped after ${i} of ${words.length} words`);
    if (last.includes("MIDWAY") && i === 2) return response.end(`${JSON.stringify({ error: "the model runner stopped" })}\n`);
    send(piece(word, false));
    await wait(40);
  }
  send(piece("", true));
  response.end(openAi ? "data: [DONE]\n\n" : undefined);
});

server.listen(4010, "127.0.0.1", () => console.log("Fake Ollama on http://localhost:4010 (not a real model)"));
