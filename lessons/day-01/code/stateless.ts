// stateless.ts - a model only knows what you send it.
type Message = { role: "user" | "assistant"; content: string };

// A pretend model. Like a real one, it can only use the messages it is given.
function fakeModel(messages: Message[]): string {
  const last = messages[messages.length - 1].content;
  const everythingUserSaid = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join(" ");

  if (/what is my name/i.test(last)) {
    const found = everythingUserSaid.match(/my name is (\w+)\./i);
    return found ? `Your name is ${found[1]}.` : "I don't know your name.";
  }
  return "Nice to meet you.";
}

const intro: Message = { role: "user", content: "My name is Priya." };
const question: Message = { role: "user", content: "What is my name?" };

const reply1 = fakeModel([intro]);
console.log("Call 1:", reply1);

console.log("Call 2, only the new question:", fakeModel([question]));

const history: Message[] = [intro, { role: "assistant", content: reply1 }, question];
console.log("Call 3, with the history:", fakeModel(history));

export {};
