"use client";
// src/app/staff/page.tsx - staff see the requests and approve them. The token stays in memory only.
import { useState } from "react";

type Request = { id: number; customerId: string; orderId: string };

export default function StaffPage() {
  const [token, setToken] = useState("");
  const [waiting, setWaiting] = useState<Request[]>([]);
  const [message, setMessage] = useState("");

  async function call(init?: RequestInit) {
    const response = await fetch("/api/staff", { ...init, headers: { "x-staff-token": token } }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (!response?.ok) throw new Error(data?.error ?? "That didn't work.");
    return data;
  }
  async function load(text = "") {
    try {
      const { waiting } = await call();
      setWaiting(waiting);
      setMessage(text || `${waiting.length} waiting`);
    } catch (error) {
      setMessage((error as Error).message);
    }
  }
  const approve = (id: number) =>
    call({ method: "POST", body: JSON.stringify({ id }) }).then((result) => load(result.message), (error) => setMessage(error.message));

  return (
    <main>
      <h1>Refund requests</h1>
      <label htmlFor="token">Staff token</label>
      <input id="token" type="password" value={token} onChange={(event) => setToken(event.target.value)} />
      <button onClick={() => load()}>Show requests</button>
      <p role="status">{message}</p>
      <ul>
        {waiting.map((request) => (
          <li key={request.id}>
            {request.customerId}, order {request.orderId} <button onClick={() => approve(request.id)}>Approve</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
