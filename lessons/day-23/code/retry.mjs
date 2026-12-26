const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const canPass = (status) => status === 429 || status >= 500;

export async function withRetry(call, { retries, baseMs, sleep = wait, random = Math.random }) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (!canPass(error.status) || attempt >= retries) throw error;
      await sleep(baseMs * 2 ** attempt * (0.5 + random() / 2));
    }
  }
}
