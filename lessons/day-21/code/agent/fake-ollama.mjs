// scripts/fake-ollama.mjs - a stand-in for Ollama that can ask for tools. It is NOT a model.
// It follows simple rules: it sees an order number and asks for a tool. It understands nothing.
// Put one of these words in a message to cause a problem on purpose:
//   BADINPUT (a wrong order number first)   NOSUCHTOOL (a tool that doesn't exist)   LOOP (never stops asking)
//   CUT (the reply ends in the middle of a tool call)   BADJSON (text instead of JSON, Day 16)   BUSY   CRASH
//   SKIPCHECK (requests a refund without checking)   LIAR (says that the refund is done)      (both Day 21)
import { createServer } from "node:http";

const call = (name, args) => ({ function: { name, arguments: args } });

function decide({ messages, tools, format }) {
  const text = messages.findLast((message) => message.role === "user")?.content ?? "";
  const last = messages.at(-1);
  const wantsRefund = /refund|money back/i.test(text);
  const orderId = text.match(/A\d{4}/)?.[0];

  if (format) {
    if (text.includes("BADJSON")) return { content: "Sure! I think this is about a refund." };
    return { content: JSON.stringify({ kind: wantsRefund ? "refund" : orderId ? "order" : "other" }) };
  }

  const has = (name) => tools?.some((tool) => tool.function.name === name);
  if (last.role === "tool" && text.includes("LIAR")) return { content: "Good news! Your order has been refunded." };
  if (last.role === "user" && text.includes("SKIPCHECK")) return { tool_calls: [call("request_refund", { orderId })] };
  if (last.tool_name === "check_refund" && last.content.includes('"allowed":true') && has("request_refund")) {
    return { tool_calls: [call("request_refund", { orderId })] };
  }

  const failed = last.role === "tool" && last.content.startsWith("Error");
  if (last.role === "tool" && !text.includes("LOOP") && !(failed && text.includes("BADINPUT"))) {
    const start = messages.findLastIndex((message) => message.role !== "tool") + 1;
    return { content: `Here is what I found: ${messages.slice(start).map((message) => message.content).join(" ")}` };
  }
  if (text.includes("NOSUCHTOOL")) return { tool_calls: [call("delete_everything", {})] };
  if (!tools?.length || !orderId) return { content: "Hello! Tell me your order number, and I will look it up." };

  const input = { orderId: text.includes("BADINPUT") && !failed ? orderId.slice(1) : orderId };
  const calls = [call("get_order_status", input)];
  if (wantsRefund && has("check_refund")) calls.push(call("check_refund", input));
  return { tool_calls: calls };
}

createServer(async (request, response) => {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const reply = (status, data) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(data));
  };
  if (request.url !== "/api/chat") return reply(404, { error: "only /api/chat exists here" });
  if (raw.includes("BUSY")) return reply(503, { error: "server busy, please try again" });
  if (raw.includes("CRASH")) return reply(500, { error: "the model runner stopped" });

  const body = JSON.parse(raw);
  const { content = "", tool_calls } = decide(body);
  console.log(`/api/chat   ${body.messages.length} messages -> ${tool_calls ? tool_calls.map((c) => c.function.name).join(", ") : "text"}`);
  reply(200, {
    message: { role: "assistant", content, ...(tool_calls && { tool_calls }) },
    done: true,
    done_reason: raw.includes("CUT") ? "length" : "stop",
    prompt_eval_count: Math.ceil(raw.length / 4),
    eval_count: Math.ceil((content.length + JSON.stringify(tool_calls ?? "").length) / 4),
  });
}).listen(4010, "127.0.0.1", () => console.log("Fake Ollama with tools on http://localhost:4010 (not a real model)"));
