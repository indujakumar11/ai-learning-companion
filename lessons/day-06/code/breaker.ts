// src/lib/breaker.ts - stop calling a service that keeps failing.
export class CircuitBreaker {
  private failures = 0;
  private openedAt = 0;

  constructor(
    private readonly maxFailures: number,
    private readonly coolDownMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  canCall() {
    if (this.failures < this.maxFailures) return true;
    return this.now() - this.openedAt >= this.coolDownMs; // the pause is over: allow a trial
  }

  succeeded() {
    this.failures = 0;
  }

  failed() {
    this.failures++;
    if (this.failures >= this.maxFailures) this.openedAt = this.now();
  }
}
