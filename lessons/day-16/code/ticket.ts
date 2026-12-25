// scripts/ticket.ts - npm run ts scripts/ticket.ts asha "Can I get my money back for A1001?"
import { chat } from "../src/lib/chat";
import { supportTools } from "../src/lib/support-tools";
import { handleTicket } from "../src/lib/workflow";

async function main() {
  const [customerId, message] = process.argv.slice(2);
  const { kind, answer, why } = await handleTicket(message, supportTools(customerId), chat);
  console.log(`kind: ${kind}`);
  console.log(answer ?? `Handed to a person (${why})`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
