// src/components/Answer.tsx - draws one answer safely.
import { answerParts } from "@/lib/answer-parts";

export default function Answer({ text }: { text: string }) {
  return (
    <div className="assistant">
      {answerParts(text).map((part, i) => {
        if (part.kind === "code") return <pre key={i} tabIndex={0}><code>{part.text}</code></pre>;
        if (part.kind === "inline") return <code key={i}>{part.text}</code>;
        return <span key={i}>{part.text}</span>;
      })}
    </div>
  );
}
