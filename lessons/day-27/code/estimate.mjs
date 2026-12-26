// estimate.mjs - the arithmetic of a design. EVERY number is an assumption that you say aloud.
import { pathToFileURL } from "node:url";

// Dollars per million tokens [in, out]. List prices on 26 December 2026. Look again before you quote them.
export const SMALL = [0.1, 0.5]; // Claude Haiku 5.5, prompts up to 100,000 tokens
export const LARGE = [2, 10]; // Claude Sonnet 5.5

export function estimate({ perDay, tokensIn, tokensOut, price, calls = 1, peak = 5, seconds = 3, batch = false }) {
  const oneCall = (tokensIn * price[0] + tokensOut * price[1]) / 1_000_000;
  const each = oneCall * calls * (batch ? 0.5 : 1);
  const peakPerSecond = (perDay / 86_400) * peak;
  return {
    each,
    day: each * perDay,
    month: each * perDay * 30,
    peakPerSecond,
    atOnce: peakPerSecond * calls * seconds, // model calls that run at the same moment
    tokensPerMinute: peakPerSecond * 60 * calls * (tokensIn + tokensOut),
  };
}

export const DESIGNS = {
  "1 shop support": { perDay: 20_000, tokensIn: 2_500, tokensOut: 300, price: SMALL, calls: 2 },
  "2 chat with PDFs": { perDay: 5_000, tokensIn: 4_000, tokensOut: 500, price: LARGE },
  "3 company documents": { perDay: 3_000, tokensIn: 3_500, tokensOut: 400, price: SMALL },
  "4 code assistant": { perDay: 8_000, tokensIn: 6_000, tokensOut: 700, price: LARGE, calls: 3 },
  "5 invoices, batch": { perDay: 100_000, tokensIn: 1_000, tokensOut: 400, price: SMALL, batch: true },
  "6 sales emails": { perDay: 2_000, tokensIn: 1_800, tokensOut: 350, price: LARGE },
  "7 meeting notes": { perDay: 1_500, tokensIn: 12_000, tokensOut: 900, price: LARGE },
  "8 writing button": { perDay: 200_000, tokensIn: 600, tokensOut: 150, price: SMALL, peak: 8, seconds: 1.5 },
  "9 comment check": { perDay: 1_000_000, tokensIn: 400, tokensOut: 30, price: SMALL, peak: 6, seconds: 1 },
  "10 research agent": { perDay: 500, tokensIn: 8_000, tokensOut: 800, price: LARGE, calls: 8, seconds: 6 },
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log("design               each      day      at once  tokens/min");
  for (const [name, load] of Object.entries(DESIGNS)) {
    const e = estimate(load);
    console.log(name.padEnd(20), `$${e.each.toFixed(5)}`, `$${e.day.toFixed(2)}`.padStart(8), e.atOnce.toFixed(1).padStart(7), Math.round(e.tokensPerMinute).toLocaleString("en-US").padStart(11));
  }
}
