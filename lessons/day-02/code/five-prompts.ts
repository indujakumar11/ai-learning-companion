// five-prompts.ts - one job, five prompts. Compare the answer, the tokens and the cost.
import { chat, type Message } from "./llm";
import { costOf } from "./cost";
import { buildPrompt } from "./prompt-kit";
import { ticketMessages } from "./ticket-prompt";

const ticket = "The export button does nothing, and I was charged for it.";
const user = (content: string): Message[] => [{ role: "user", content }];

const prompts: [string, Message[]][] = [
  ["1 vague", user(`What is this? ${ticket}`)],
  ["2 clear task", user(`Is this support ticket about billing, a bug, or something else? ${ticket}`)],
  ["3 task and format", user(`Label this ticket billing, bug, feature_request or other. Answer with the label only. ${ticket}`)],
  ["4 labelled parts", user(buildPrompt({
    task: "Label the ticket billing, bug, feature_request or other.",
    rules: ["Answer with the label only.", "If two labels fit, choose the one that blocks the customer's work."],
    userInput: ticket,
  }))],
  ["5 with examples", ticketMessages(ticket)],
];

async function main() {
  for (const [name, messages] of prompts) {
    const start = Date.now();
    const reply = await chat(messages, { temperature: 0, maxTokens: 100 });
    const seconds = ((Date.now() - start) / 1000).toFixed(1);
    const per1000 = (costOf(reply.tokensIn, reply.tokensOut) * 1000).toFixed(2);
    console.log(`${name}: ${reply.tokensIn} in, ${reply.tokensOut} out, ${seconds} s, $${per1000} per 1,000 calls`);
    console.log(`   ${reply.text.replaceAll("\n", " ").slice(0, 70)}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
