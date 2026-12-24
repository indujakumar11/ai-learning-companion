// hello.ts - your first call to a real model.
import { chat } from "./llm";

async function main() {
  const reply = await chat([
    { role: "user", content: "In one sentence, what is a React hook?" },
  ]);
  console.log(reply.text);
  console.log("Stopped because:", reply.doneReason);
  console.log("Tokens in:", reply.tokensIn, "Tokens out:", reply.tokensOut);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
