// scripts/retry-check.ts - watch the retries without waiting. No model needed.
import { withRetry } from "../src/lib/retry";

async function run(name: string, failures: number, shouldRetry: boolean) {
  let calls = 0;
  const waits: number[] = [];
  const job = async () => {
    calls++;
    if (calls <= failures) throw new Error("busy");
    return "answer";
  };
  const result = await withRetry(job, {
    shouldRetry: () => shouldRetry,
    sleep: async (ms) => void waits.push(ms),
    random: () => 0.5, // always half of the longest wait, so the output is the same each time
  }).catch((error: Error) => `gave up: ${error.message}`);
  console.log(`${name}: ${calls} calls, waits [${waits}], ${result}`);
}

async function main() {
  await run("Fails twice, then works", 2, true);
  await run("Never works", 99, true);
  await run("Our own mistake", 99, false);
}

main();
