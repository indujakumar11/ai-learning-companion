// src/lib/rate-limit.ts - a short burst is fine, a flood is not.
type Bucket = { tokens: number; last: number };

export class RateLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(
    private readonly burst: number, // how many calls at once
    private readonly perSecond: number, // how fast calls come back
    private readonly now: () => number = Date.now,
  ) {}

  /** Returns 0 if the call may go ahead, or the number of seconds to wait. */
  secondsToWait(visitor: string): number {
    const time = this.now();
    const bucket = this.buckets.get(visitor) ?? { tokens: this.burst, last: time };
    bucket.tokens = Math.min(this.burst, bucket.tokens + ((time - bucket.last) / 1000) * this.perSecond);
    bucket.last = time;

    // Forget the visitor seen longest ago, so invented addresses cannot fill the memory.
    this.buckets.delete(visitor);
    if (this.buckets.size >= 1000) this.buckets.delete(this.buckets.keys().next().value!);
    this.buckets.set(visitor, bucket);

    if (bucket.tokens < 1) return Math.ceil((1 - bucket.tokens) / this.perSecond);
    bucket.tokens -= 1;
    return 0;
  }
}
