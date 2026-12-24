// src/components/Chat.tsx - the finished chat screen.
"use client";
import { useEffect, useRef, useState } from "react";
import Answer from "@/components/Answer";
import { MAX_MESSAGES } from "@/lib/chat-rules";
import type { ChatMessage } from "@/lib/chat-schema";
import type { ChatEvent } from "@/lib/events";
import { readLines } from "@/lib/read-lines";
import { loadChat, saveChat } from "@/lib/saved-chat";

type Status = "ready" | "waiting" | "streaming" | "error";

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>(loadChat);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status>("ready");
  const [note, setNote] = useState("");
  const stopRef = useRef<AbortController | null>(null);
  const busy = status === "waiting" || status === "streaming";

  // Save when an answer is finished, not on every word.
  useEffect(() => {
    if (!busy) saveChat(messages);
  }, [messages, busy]);

  async function ask(history: ChatMessage[]) {
    const stop = new AbortController();
    stopRef.current = stop;
    setMessages(history);
    setStatus("waiting");
    setNote("");
    let answer = "";
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-MAX_MESSAGES) }),
        signal: stop.signal,
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Something went wrong. Please try again.");
      }

      let finished = false;
      for await (const line of readLines(response.body)) {
        const event: ChatEvent = JSON.parse(line);
        if (event.type === "error") throw new Error(event.message);
        if (event.type === "text") {
          answer += event.text;
          setMessages([...history, { role: "assistant", content: answer }]);
          setStatus("streaming");
        }
        if (event.type === "done") {
          finished = true;
          setNote(`${event.tokensIn} tokens in, ${event.tokensOut} out${event.cutOff ? ". The answer was cut off." : ""}`);
        }
      }
      if (!finished) throw new Error("The connection ended early.");
      setStatus("ready");
    } catch (error) {
      if (stop.signal.aborted) {
        setNote("Stopped.");
        setStatus("ready");
        return;
      }
      const offline = error instanceof TypeError;
      setNote(offline ? "The connection was lost. Check your network." : (error as Error).message);
      setStatus("error");
    }
  }

  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    ask([...messages, { role: "user", content: text }]);
  }

  function tryAgain() {
    const lastQuestion = messages.findLastIndex((message) => message.role === "user");
    ask(messages.slice(0, lastQuestion + 1)); // drop the half-finished answer
  }

  return (
    <main className="chat">
      <header>
        <h1>Chat</h1>
        <button onClick={() => { setMessages([]); setNote(""); setStatus("ready"); }} disabled={busy || messages.length === 0}>
          New chat
        </button>
      </header>
      <div role="log" aria-label="Conversation" aria-busy={busy}>
        {messages.length === 0 && <p>Ask something about React and AI.</p>}
        {messages.map((message, i) =>
          message.role === "user" ? <p key={i} className="user">{message.content}</p> : <Answer key={i} text={message.content} />,
        )}
      </div>
      {status === "waiting" && <p role="status">Thinking…</p>}
      {status === "ready" && note && <p role="status">{note}</p>}
      {status === "error" && (
        <p role="alert">
          {note} <button onClick={tryAgain}>Try again</button>
        </p>
      )}
      <form onSubmit={send}>
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={4000} aria-label="Message" />
        {busy ? (
          <button type="button" onClick={() => stopRef.current?.abort()}>Stop</button>
        ) : (
          <button disabled={!input.trim()}>Send</button>
        )}
      </form>
    </main>
  );
}
