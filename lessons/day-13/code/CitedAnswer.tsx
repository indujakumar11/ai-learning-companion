"use client";
// src/components/CitedAnswer.tsx - an answer whose numbers open the passage they point to.
import { useState } from "react";
import { citationParts } from "@/lib/citation-parts";

export type ShownSource = { number: number; where: string; text: string; cited: boolean };

export function CitedAnswer({ text, sources }: { text: string; sources: ShownSource[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const passage = sources.find((source) => source.number === open);

  return (
    <div className="answer">
      <p>
        {citationParts(text).map((part, i) =>
          part.type === "text" ? (
            part.text
          ) : (
            <button key={i} className="cite" aria-label={`Show source ${part.number}`} onClick={() => setOpen(part.number)}>
              {part.number}
            </button>
          ),
        )}
      </p>
      <ul>
        {sources.filter((source) => source.cited).map((source) => (
          <li key={source.number}>
            [{source.number}] {source.where}
          </li>
        ))}
      </ul>
      {passage && (
        <blockquote>
          <strong>{passage.where}</strong>
          <p>{passage.text}</p>
          <button className="plain" onClick={() => setOpen(null)}>
            Close
          </button>
        </blockquote>
      )}
    </div>
  );
}
