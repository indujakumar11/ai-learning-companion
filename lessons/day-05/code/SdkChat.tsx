// src/components/SdkChat.tsx - the same screen, using useChat.
"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";

export default function SdkChat() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, stop, regenerate, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat-sdk" }),
  });
  const busy = status === "submitted" || status === "streaming";

  function send(event: React.FormEvent) {
    event.preventDefault();
    if (!input.trim() || busy) return;
    sendMessage({ text: input });
    setInput("");
  }

  return (
    <main className="chat">
      <h1>Chat with the AI SDK</h1>
      <div role="log" aria-label="Conversation">
        {messages.map((message) => (
          <p key={message.id} className={message.role}>
            {message.parts.map((part, i) => (part.type === "text" ? <span key={i}>{part.text}</span> : null))}
          </p>
        ))}
      </div>
      {status === "submitted" && <p role="status">Thinking…</p>}
      {error && (
        <p role="alert">
          The answer failed. <button onClick={() => regenerate()}>Try again</button>
        </p>
      )}
      <form onSubmit={send}>
        <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="Message" />
        {busy ? (
          <button type="button" onClick={() => stop()}>Stop</button>
        ) : (
          <button disabled={!input.trim()}>Send</button>
        )}
      </form>
    </main>
  );
}
