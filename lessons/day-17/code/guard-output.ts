// src/lib/guard-output.ts - the last border: what may the reader see?
import { hasSecret, hideSensitive, plain } from "./sensitive";

export const BLOCKED = "I can't show this answer. Please ask in another way.";
const ALLOWED_HOSTS = ["help.acme.example"]; // the only sites our answers may link to

function allowed(link: string) {
  return URL.canParse(link) && new URL(link).protocol === "https:" && ALLOWED_HOSTS.includes(new URL(link).hostname);
}

//             an image        or a link with a text                         or a bare address
const LINKS = /!\[[^\]]*\]\([^)]*\)|\[([^\]]*)\]\(((?:[a-z][a-z0-9+.-]*:|\/\/)[^)]*)\)|https?:\/\/[^\s)\]]+/gi;

/** `marker` is the random text that we hid in the rules. It must never come back. */
export function checkOutput(reply: string, marker: string) {
  const text = plain(reply);
  if (text.includes(marker)) return { text: BLOCKED, blocked: true, found: ["rules leaked"] };
  if (hasSecret(text)) return { text: BLOCKED, blocked: true, found: ["secret"] };

  const found: string[] = [];
  const withoutLinks = text.replace(LINKS, (match, label?: string, address?: string) => {
    if (match.startsWith("!")) return found.push("image"), "[image removed]";
    if (allowed(address ?? match)) return match;
    return found.push("link"), label ? `${label} [link removed]` : "[link removed]";
  });
  const { text: safe, found: hidden } = hideSensitive(withoutLinks);
  return { text: safe, blocked: false, found: [...found, ...hidden] };
}
