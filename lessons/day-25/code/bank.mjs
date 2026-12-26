// bank.mjs - a pretend bank that writes down every payment
export const payments = [];
export const bank = { broken: false };
export async function payBack(orderId, amount) {
  if (bank.broken) throw new Error("connect ECONNREFUSED db-7.internal:5432");
  payments.push({ orderId, amount });
}
