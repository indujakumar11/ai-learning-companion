import { fitToWindowKeepingStart } from "./trim-solution";
import type { Message } from "./trim";

// Ten messages of 50 characters each, so about 20 tokens each.
const chat: Message[] = Array.from({ length: 10 }, (_, i) => ({
  role: i % 2 === 0 ? "user" : "assistant",
  content: `Message ${i + 1}. `.padEnd(50, "x"),
}));

const kept = fitToWindowKeepingStart(chat, 100);
console.log(kept.map((m) => m.content.slice(0, 11).trim()).join(" | "));
