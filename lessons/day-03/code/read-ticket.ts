// read-ticket.ts - a real ticket, a real model, checked data.
import { askForJson } from "./ask-json";
import { chat } from "./llm";
import { buildPrompt } from "./prompt-kit";
import { Ticket } from "./ticket";

const email = `Hi, since this morning the export button does nothing.
I have a client meeting at 3pm and I need that file! Dana, dana@example.com`;

async function main() {
  const ticket = await askForJson(chat, Ticket, [
    { role: "system", content: "You turn support emails into JSON. Use only facts from the email." },
    {
      role: "user",
      content: buildPrompt({
        task: "Fill in category, urgency, summary and customer_email for this email.",
        rules: [
          "urgency is 1 (can wait) to 5 (the customer cannot work).",
          "customer_email is null if the email address is missing. Never guess one.",
        ],
        userInput: email,
      }),
    },
  ]);

  // The shape is right. Now check a fact: is that address really in the email?
  if (ticket.customer_email && !email.includes(ticket.customer_email)) ticket.customer_email = null;
  console.log(ticket);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
