"use client";
// src/components/Workspace.tsx - your documents, and the conversation about them.
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { send } from "@/lib/send";
import { CitedAnswer, type ShownSource } from "./CitedAnswer";

type Doc = { source: string; pages: number | null; chunks: number };
type Item = { question: string; text?: string; sources?: ShownSource[]; error?: string };

export function Workspace({ email }: { email: string }) {
  const router = useRouter();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [chosen, setChosen] = useState(""); // "" means all documents
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const loadDocs = useCallback(
    () => send<{ docs: Doc[] }>("/api/docs").then(({ docs }) => setDocs(docs), (problem) => setError(problem.message)),
    [],
  );
  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  async function run(label: string, job: () => Promise<unknown>) {
    setBusy(label);
    setError("");
    try {
      await job();
    } catch (problem) {
      setError((problem as Error).message);
    }
    setBusy("");
  }

  function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be chosen again
    if (!file) return;
    const body = new FormData();
    body.set("file", file);
    void run("Reading the PDF...", () => send("/api/docs", { method: "POST", body }).then(loadDocs));
  }

  function remove(source: string) {
    if (!confirm(`Delete ${source}?`)) return;
    if (chosen === source) setChosen("");
    void run("Deleting...", () => send(`/api/docs?source=${encodeURIComponent(source)}`, { method: "DELETE" }).then(loadDocs));
  }

  function askQuestion(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const question = String(new FormData(form).get("question")).trim();
    if (!question) return;
    form.reset();
    setItems((old) => [...old, { question }]);
    const finish = (result: Partial<Item>) => setItems((old) => [...old.slice(0, -1), { question, ...result }]);
    void run("Searching...", async () => {
      const body = JSON.stringify({ question, source: chosen || undefined });
      await send<Item>("/api/ask", { method: "POST", body }).then(finish, (problem) => finish({ error: problem.message }));
    });
  }

  const logOut = () => run("Logging out...", () => send("/api/auth", { method: "DELETE" }).then(() => router.refresh()));

  return (
    <main className="workspace">
      <header>
        <h1>Chat with your PDFs</h1>
        <span>{email}</span>
        <button className="plain" onClick={logOut}>
          Log out
        </button>
      </header>

      <section aria-label="Documents">
        <label className="upload">
          Add a PDF
          <input type="file" accept="application/pdf" onChange={upload} disabled={busy !== ""} />
        </label>
        <ul>
          {docs.map((doc) => (
            <li key={doc.source}>
              {doc.source} <small>{doc.pages} pages</small>
              <button className="plain" aria-label={`Delete ${doc.source}`} onClick={() => remove(doc.source)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Questions" aria-live="polite">
        {items.map((item, i) => (
          <article key={i}>
            <h2>{item.question}</h2>
            {item.text && <CitedAnswer text={item.text} sources={item.sources ?? []} />}
            {item.error && <p role="alert">{item.error}</p>}
          </article>
        ))}
      </section>

      {busy && <p role="status">{busy}</p>}
      {error && <p role="alert">{error}</p>}

      <form onSubmit={askQuestion}>
        <select aria-label="Search in" value={chosen} onChange={(event) => setChosen(event.target.value)}>
          <option value="">All documents</option>
          {docs.map((doc) => (
            <option key={doc.source}>{doc.source}</option>
          ))}
        </select>
        <input name="question" aria-label="Question" placeholder="Ask about your documents" maxLength={500} />
        <button disabled={busy !== "" || docs.length === 0}>Ask</button>
      </form>
    </main>
  );
}
