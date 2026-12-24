// src/components/Waiting.tsx - says something new if the wait is long.
"use client";
import { useEffect, useState } from "react";

export default function Waiting() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 10_000);
    return () => clearTimeout(timer);
  }, []);

  return <p role="status">{slow ? "Still working. The first answer can take a minute." : "Thinking…"}</p>;
}
