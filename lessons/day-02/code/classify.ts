// classify.ts - ask the model, then check its answer.
import { chat } from "./llm";
import { ticketMessages, toCategory } from "./ticket-prompt";

async function main() {
  const ticket = "My card was declined but the money left my account.";
  const reply = await chat(ticketMessages(ticket), { temperature: 0, maxTokens: 20 });
  console.log("The model wrote:", JSON.stringify(reply.text));
  console.log("The app uses:", toCategory(reply.text));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
