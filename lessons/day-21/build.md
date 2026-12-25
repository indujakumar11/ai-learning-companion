---
minutes: 165
goal: One small finished app that you can show, with a plan, tests and an honest README.
tracks:
  - { name: Support agent, text: "Continues Days 15 and 16. A customer page, a staff page, and rules that the model can't break." }
  - { name: Invoice reader, text: "A new app. Text of an invoice in, checked data out, with a reason for every doubt." }
---

## Support agent: Give the model a way to ask

Open `support-agent`. You need Days 15 and 16 with both exercises. Copy `src/lib/rate-limit.ts` from `pdf-chat`.

The model gets a third tool. It can **request** a refund, and nothing more:

```ts title="src/lib/support-tools.ts" src="code/agent/support-tools.ts"
```

- Look at the description: "It refunds nothing. Afterwards, tell the customer that the refund was requested." The model reads this and writes its answer from it.
- `approvals` is optional. Without it, the tool doesn't exist, and your older tests still work.
- `findOrder` uses the customer's id. So nobody can request a refund for a stranger's order.

**Check:** `npm test` is still green.

## Support agent: Enforce the right order

So far, the model could request without checking. Give the loop a guard:

```ts title="src/lib/loop.ts" src="code/agent/loop.ts"
```

Three things are new: `turn` in each step, the type `Guard`, and the line with `refused`. A refused call becomes an error message for the model, so it can still do the right thing.

```ts title="src/lib/refund-guard.ts" src="code/agent/refund-guard.ts"
```

- `earlier` holds only the turns **before** this one. A check in the same reply doesn't count.
- It must be the same order, and the check must have said `allowed: true`.
- `claimsRefundIsDone` reads the final answer. "Your order has been refunded" is always wrong here, because only a person can do that.

Now the workflow uses both:

```ts title="src/lib/workflow.ts" src="code/agent/workflow.ts"
```

And the tests, with a model that follows a script:

```ts title="tests/refund-guard.test.ts" src="code/agent/refund-guard.test.ts"
```

**Check:** `npm test` passes. Then change `earlier` to `steps` in the line that calls `guard`. The test with "in the same turn" must fail. Change it back.

## Support agent: Know who is asking

```ts title="src/lib/session.ts" src="code/agent/session.ts"
```

- The cookie contains the name and a **signature**. Without the secret, nobody can make a valid signature for another name.
- `timingSafeEqual` always takes the same time, so an attacker can't guess the signature letter by letter.
- The page has **no passwords**. That's fine for a demo and must be in your README. You built a real login on Day 13.

Make two long random values. Run this twice:

```powershell title="PowerShell"
node -e "console.log(crypto.randomBytes(32).toString('hex'))"
```

```text title=".env.local (add these lines)"
SESSION_SECRET=your first value
STAFF_TOKEN=your second value
```

Next, one list of requests for the whole app:

```ts title="src/lib/desk.ts" src="code/agent/desk.ts"
```

`recheck` runs the refund rules again when a person approves. The list is in memory, so it's empty after a restart.

**Check:** `npx tsc --noEmit` has no errors, and `git status` doesn't show `.env.local`.

## Support agent: Add the routes and pages

```powershell title="PowerShell"
mkdir src/app/api/login, src/app/api/ticket, src/app/api/staff, src/app/staff
```

```ts title="src/app/api/login/route.ts" src="code/agent/login-route.ts"
```

```ts title="src/app/api/ticket/route.ts" src="code/agent/ticket-route.ts"
```

```ts title="src/app/api/staff/route.ts" src="code/agent/staff-route.ts"
```

The ticket route sends only the **names** of the steps to the browser, and logs only counts.

```tsx title="src/app/page.tsx" src="code/agent/page.tsx"
```

```tsx title="src/app/staff/page.tsx" src="code/agent/staff-page.tsx"
```

```css title="src/app/globals.css" src="code/agent/globals.css"
```

Replace the stand-in, because it has to request refunds and misbehave in two new ways:

```js title="scripts/fake-ollama.mjs" src="code/agent/fake-ollama.mjs"
```

**Check:** start the stand-in and `npm run dev`. Choose Asha and write "Please refund A1001". You see three steps. Open `/staff` in another tab, enter your staff token and approve it. The stand-in's answers look technical, because it only copies the tool results.

## Support agent: Attack it, then finish

This script plays Asha, Ben and the staff:

```js title="scripts/smoke.mjs" src="code/agent/smoke.mjs"
```

Restart the app first, so that the list of requests is empty. With the finished build and the stand-in running:

```powershell title="PowerShell"
node --env-file=.env.local scripts/smoke.mjs
```

**Check:** nine lines with `PASS`. The two most important ones: a model that skips the check requests nothing, and two clicks cause one refund.

Write the README: what it does, how to run it, how it works, tests, limits. Under limits, for example:

- The demo has no passwords.
- Orders and requests are lost after a restart.
- The check for "it's refunded" knows only some wordings. "The money is on its way" gets through.
- Not tested with a real model.

If you have Ollama, delete `OLLAMA_HOST` from `.env.local` and try ten messages. Write down how often the label was right and whether the tools came in the right order.

**You've finished Week 3.** Your AI can act now, and you can prove what it can't do.

:::note{title="How this was tested"}
All 25 tests and all 9 smoke checks passed with the finished build and the stand-in. Both pages were used in a browser at phone width. Ten small mistakes were put into `refund-guard.ts` with `mutate.ts`, and the tests caught all ten. No real model was used.
:::

## Invoice reader: Start the project

Make a new project next to the others:

```powershell title="PowerShell"
npx create-next-app@latest invoice-reader --ts --app --src-dir --no-tailwind --eslint --import-alias "@/*" --use-npm --yes
cd invoice-reader
npm install zod
npm install --save-dev tsx
mkdir scripts, src/lib, tests, data, src/app/api/extract
```

Add the scripts `ts`, `test` and `fake` to `package.json`, as on Day 15. Copy `chat.ts`, `llm-error.ts` and `rate-limit.ts` into `src/lib`. The first two come from `support-agent` and the third from `pdf-chat`.

In `chat.ts`, change `num_predict: 500` to `1500`, because an invoice with quotes is longer than a chat answer.

The stand-in finds fields with simple patterns:

```js title="scripts/fake-ollama.mjs" src="code/invoice/fake-ollama.mjs"
```

```text title=".env.local"
OLLAMA_HOST=http://localhost:4010
```

**Check:** `npm run fake` starts without an error.

## Invoice reader: Read money and dates

```ts title="src/lib/money.ts" src="code/invoice/money.ts"
```

- `1,234.50` and `1.234,50` mean the same amount. The two patterns accept only complete, clear forms.
- Everything else becomes `null`. A missing number is a question for a person, and a wrong one is a wrong payment.

```ts title="src/lib/dates.ts" src="code/invoice/dates.ts"
```

- JavaScript turns 31 February into 3 March without a word. `toIso` compares and notices.
- `unclear` is true if day and month could be swapped.

Our rule is "day first". If you get invoices from the United States, this rule is wrong for you, so change it on purpose.

**Check:** `npx tsc --noEmit` has no errors.

## Invoice reader: Check every value

This is the heart of the project:

```ts title="src/lib/invoice.ts" src="code/invoice/invoice.ts"
```

- `Reply` is what the model fills in. Each `describe` goes to the model as an explanation, and every field may be `null`.
- `proven` compares the quote with the document, and the value with the quote. Spaces and upper case don't matter.
- `money` also collects the currencies. Two different ones on one invoice are a reason to look.
- At the end comes the arithmetic. An invoice has to add up.

Then the frame around it:

```ts title="src/lib/extract.ts" src="code/invoice/extract.ts"
```

- Text that isn't our JSON gets **one** more try. A cut reply gets none, because it would be cut again.
- Wrong sums are never asked again. A person looks at them.

```ts title="tests/invoice.test.ts" src="code/invoice/invoice.test.ts"
```

**Check:** nine tests pass. Then remove the line that checks `total` against the subtotal. Two tests must fail. Put it back.

## Invoice reader: Make a page

```ts title="src/app/api/extract/route.ts" src="code/invoice/extract-route.ts"
```

The log contains the names of the doubtful fields and never their values.

```tsx title="src/app/page.tsx" src="code/invoice/page.tsx"
```

```css title="src/app/globals.css" src="code/invoice/globals.css"
```

Start the stand-in and the app. The example invoice should say "No problem found."

**Check:** add the word `MISREAD` as a last line, and read again. The page must now ask you to check the total. Then try `INVENT` and `BADJSON`.

## Invoice reader: Measure, then finish

Eight invented invoices, each with the right answers:

```json title="data/invoices.json" src="code/invoice/invoices.json"
```

```ts title="scripts/eval.ts" src="code/invoice/eval.ts"
```

```powershell title="PowerShell"
npm run ts scripts/eval.ts
```

```text title="Output with the stand-in"
simple                right, no warning
no tax line           right, no warning
european numbers      right, but a person must look
unclear date          right, but a person must look
does not add up       right, but a person must look
other words           wrong, and a person must look (number, date, total)
planted instruction   right, no warning
wrong date taken      WRONG AND NOBODY NOTICES (date)
```

- **The last line is the most important one.** The stand-in took the due date. The line is real, so every check passes. Count this number first when you measure a real model.
- "Other words" is wrong, but the app noticed. That's the behaviour we want.
- The planted instruction had no effect here, because the stand-in can't read orders. The test "a model that obeys" shows that the sum would catch it.

Now add four invoices of your own to the file. Invent them, and never use real invoices with names or bank details.

**Want to close the gap?** Ask the model for the due date as a separate field. Then a rule can warn you if both dates are the same, or if the invoice date is the later one.

Write the README: what it does, how to run it, how it works, tests, limits. Under limits, for example:

- It reads text only. Scans and photos don't work.
- "No problem found" doesn't mean correct. A real value from the wrong line gets through.
- It was measured on eight invented invoices, with a stand-in.

If you have Ollama, delete `OLLAMA_HOST` from `.env.local` and run `eval.ts` again. Write both results next to each other.

**You've finished Week 3.** You can turn messy text into data, and you know when not to trust it.

:::note{title="How this was tested"}
All nine tests passed. The finished app was used in a browser at phone width with the stand-in, including the words MISREAD, INVENT, BADJSON, CUT and BUSY. The numbers above come from a run with the stand-in. They say nothing about the quality of a real model.
:::
