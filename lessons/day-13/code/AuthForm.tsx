"use client";
// src/components/AuthForm.tsx - log in, or make an account.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/send";

export function AuthForm() {
  const router = useRouter();
  const [action, setAction] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await send("/api/auth", {
        method: "POST",
        body: JSON.stringify({ action, email: form.get("email"), password: form.get("password") }),
      });
      router.refresh(); // the server looks at the new cookie and sends the other screen
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  const isLogin = action === "login";
  return (
    <main className="auth">
      <h1>Chat with your PDFs</h1>
      <form onSubmit={submit}>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password (at least 10 characters)
          <input name="password" type="password" minLength={10} autoComplete={isLogin ? "current-password" : "new-password"} required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>{busy ? "Please wait..." : isLogin ? "Log in" : "Create account"}</button>
      </form>
      <button className="plain" onClick={() => setAction(isLogin ? "register" : "login")}>
        {isLogin ? "I need an account" : "I already have an account"}
      </button>
    </main>
  );
}
