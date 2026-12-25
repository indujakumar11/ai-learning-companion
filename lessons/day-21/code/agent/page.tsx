"use client";
// src/app/page.tsx - the customer's page: one message, one answer, and the tools that were used.
import { useState } from "react";

type Reply = { answer?: string; steps?: { tool: string; ok: boolean }[]; error?: string };

const post = (path: string, data: unknown) =>
  fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

export default function SupportPage() {
  const [customer, setCustomer] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);

  async function choose(name: string) {
    const response = await post("/api/login", { customer: name }).catch(() => null);
    setCustomer(response?.ok ? name : "");
    setReply(response?.ok ? null : { error: "That didn't work. Please try again." });
  }

  async function send(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = new FormData(event.currentTarget).get("message");
    setBusy(true);
    setReply(null);
    setReply(await post("/api/ticket", { message }).then((r) => r.json()).catch(() => ({ error: "No connection." })));
    setBusy(false);
  }

  return (
    <main>
      <h1>Acme Cloud support</h1>
      <p>Demo without passwords. Who are you?</p>
      {["asha", "ben"].map((name) => (
        <button key={name} aria-pressed={customer === name} onClick={() => choose(name)}>
          {name}
        </button>
      ))}
      <form onSubmit={send}>
        <label htmlFor="message">Your message</label>
        <textarea id="message" name="message" rows={3} maxLength={500} required />
        <button disabled={busy || !customer}>{busy ? "One moment..." : "Send"}</button>
      </form>
      <div aria-live="polite">
        {reply?.error && <p role="alert">{reply.error}</p>}
        {reply?.answer && <p className="answer">{reply.answer}</p>}
        {reply?.steps?.map((step, i) => (
          <p key={i}>
            <small>
              {i + 1}. {step.tool}: {step.ok ? "done" : "refused or failed"}
            </small>
          </p>
        ))}
      </div>
    </main>
  );
}
