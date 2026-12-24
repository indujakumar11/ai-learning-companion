// src/lib/retry.ts - try again, but politely.
type RetryOptions = {
  shouldRetry: (error: unknown) => boolean;
  attempts?: number; // total tries, counting the first
  baseMs?: number;
  maxMs?: number;
  sleep?: (ms: number) => Promise<void>; // tests pass a fake, so they don't wait
  random?: () => number;
};

const realSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function withRetry<T>(job: () => Promise<T>, options: RetryOptions): Promise<T> {
  const { shouldRetry, attempts = 3, baseMs = 500, maxMs = 8000, sleep = realSleep, random = Math.random } = options;
  for (let attempt = 1; ; attempt++) {
    try {
      return await job();
    } catch (error) {
      if (attempt >= attempts || !shouldRetry(error)) throw error;
      const longest = Math.min(baseMs * 2 ** (attempt - 1), maxMs); // 500, 1000, 2000 ...
      await sleep(random() * longest);
    }
  }
}
