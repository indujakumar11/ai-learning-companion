"use client";
// src/app/page.tsx - paste an invoice, see the values and everything that needs a look.
import { useState } from "react";
import type { Extraction } from "@/lib/extract";

type Result = Exclude<Extraction, { status: "failed" }>;

const SAMPLE = `Bluebird Cables
Invoice number: BC-2041
Date: 14 March 2026

USB-C cable, 20 pieces    €180.00
Network cable, 5 pieces    €30.00

Subtotal: €210.00
VAT: €39.90
Total: €249.90`;

const show = (value: string | number | null) => (value === null ? "-" : typeof value === "number" ? (value / 100).toFixed(2) : value);

export default function InvoicePage() {
  const [text, setText] = useState(SAMPLE);
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState("");

  async function read() {
    setResult(null);
    setMessage("Reading...");
    try {
      const response = await fetch("/api/extract", { method: "POST", body: JSON.stringify({ text }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setResult(data);
      setMessage(data.status === "ok" ? "No problem found." : "Please check this invoice.");
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  return (
    <main>
      <h1>Invoice reader</h1>
      <label htmlFor="text">Text of the invoice</label>
      <textarea id="text" rows={12} value={text} onChange={(event) => setText(event.target.value)} />
      <button onClick={read} disabled={message === "Reading..."}>
        Read the invoice
      </button>
      <p role="status">{message}</p>
      {result && (
        <dl>
          {Object.entries(result.invoice).map(([field, value]) => (
            <div key={field}>
              <dt>{field}</dt>
              <dd>{show(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      <ul>
        {result?.issues.map((issue, i) => (
          <li key={i}>
            <strong>{issue.field}</strong>: {issue.message}
          </li>
        ))}
      </ul>
    </main>
  );
}
