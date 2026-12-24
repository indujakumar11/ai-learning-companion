// cost.ts - turn token counts into money.
// These prices are INVENTED for practice. Look up real ones on your provider's price page.
const PRICE_IN = 2; // dollars per million input tokens
const PRICE_OUT = 10; // dollars per million output tokens

export function costOf(tokensIn: number, tokensOut: number) {
  return (tokensIn * PRICE_IN + tokensOut * PRICE_OUT) / 1_000_000;
}
