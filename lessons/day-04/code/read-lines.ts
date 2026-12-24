// src/lib/read-lines.ts - turn a stream of bytes into complete lines.
export async function* readLines(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = ""; // the start of a line whose end has not arrived yet
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      rest += decoder.decode(value, { stream: true });
      const lines = rest.split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) if (line.trim()) yield line;
    }
    if (rest.trim()) yield rest;
  } finally {
    await reader.cancel().catch(() => {}); // stop the sender if we stop reading early
  }
}
