// src/lib/token-budget.ts - stop when the whole app has used its tokens for today.
export class DailyBudget {
  private day = "";
  private used = 0;

  constructor(
    private readonly limit: number,
    private readonly now: () => number = Date.now,
  ) {}

  private startNewDay() {
    const today = new Date(this.now()).toISOString().slice(0, 10); // the date in UTC
    if (today !== this.day) {
      this.day = today;
      this.used = 0;
    }
  }

  hasRoomFor(tokens: number) {
    this.startNewDay();
    return this.used + tokens <= this.limit;
  }

  record(tokens: number) {
    this.startNewDay();
    this.used += tokens;
  }
}
