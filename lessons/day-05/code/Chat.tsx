// src/components/Chat.tsx - a chat screen that says what is happening.
"use client";
import { useState } from "react";
import { MAX_MESSAGES } from "@/lib/chat-rules";
import type { ChatMessage } from "@/lib/chat-schema";

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"ready" | "waiting" | "error">("ready");
  const [problem, setProblem] = useState("");

  async function ask(history: ChatMessage[]) {
    setMessages(history);
    setStatus("waiting");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-MAX_MESSAGES) }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
      setMessages([...history, { role: "assistant", content: data.reply }]);
      setStatus("ready");
    } catch (error) {
      // fetch throws a TypeError when the server cannot be reached at all
      const offline = error instanceof TypeError;
      setProblem(offline ? "Could not reach the server. Check your connection." : (error as Error).message);
      setStatus("error");
    }
  }

  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || status === "waiting") return;
    setInput("");
    ask([...messages, { role: "user", content: text }]);
  }

  return (
    <main className="chat">
      <h1>Chat</h1>
      <div role="log" aria-label="Conversation">
        {messages.length === 0 && <p>Ask something about React and AI.</p>}
        {messages.map((message, i) => (
          <p key={i} className={message.role}>{message.content}</p>
        ))}
      </div>
      {status === "waiting" && <p role="status">Thinking…</p>}
      {status === "error" && (
        <p role="alert">
          {problem} <button onClick={() => ask(messages)}>Try again</button>
        </p>
      )}
      <form onSubmit={send}>
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={4000} aria-label="Message" />
        <button disabled={status === "waiting" || !input.trim()}>Send</button>
      </form>
    </main>
  );
}
