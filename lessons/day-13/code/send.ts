// src/lib/send.ts - call our own API, and turn every failure into a message we can show.
export async function send<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options).catch(() => null);
  if (!response) throw new Error("No connection. Please try again.");
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data;
}
