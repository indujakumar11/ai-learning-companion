---
minutes: 150
goal: Make your own chat stream its answers, stop on demand, and protect the model with retries and limits.
---

## Agree on the messages

Start with two terminals: `node scripts/fake-ollama.mjs` and `npm run dev`. Your chat from Day 5 should still work.

Your server and your browser need a shared language for the stream. Three kinds of message are enough:

```ts title="src/lib/events.ts" src="code/events.ts"
```

- `text` is the next piece of the answer.
- `done` means that it finished, and says what it used.
- `error` is a failure that happened after the 200 was sent.

This is a **discriminated union**. Once your code checks `event.type`, TypeScript knows which other fields exist.

You send your own messages instead of passing on Ollama's. If you change provider, the browser code stays the same.

**Check:** `npx tsc --noEmit` shows no errors.

## Stream from the model

Replace `src/lib/llm.ts`. The request now has its own function, and `chatStream` is new.

```ts title="src/lib/llm.ts" src="code/llm.ts"
```

- `async function*` hands back one event at a time, while the model is still writing.
- `tooSlow` limits the wait for the **first** word. `clearTimeout` then removes the limit, so a long answer isn't cut off just because your computer is slow.
- `data.error` catches a failure in the middle of a stream.
- The last `throw` matters. If the stream ends without `done`, the answer is incomplete, and nobody should think it is finished.

**Check:** `npx tsc --noEmit` again. The chat still works, because `chat` has not changed.

## Stream from your route

Your route now has two phases, and an error is handled differently in each.

```ts title="src/app/api/chat/route.ts" src="code/route-stream.ts"
```

- **Phase 1** waits for the first piece. If Ollama is off or the model is missing, you find out here and can still send a real status code.
- **Phase 2** sends the pieces on. A failure now becomes an `error` event.
- `pull` runs each time the browser is ready for more, and asks the generator for one more event.
- `cancel` runs when the browser goes away. It calls `stop.abort()`, which ends the request to Ollama.

**Check:** the chat page is broken for now, because it expects one JSON reply. That is normal. Look at the stream itself by running this in the browser's console, on your page:

```js title="Browser console"
const r = await fetch("/api/chat", {
  method: "POST",
  body: JSON.stringify({ messages: [{ role: "user", content: "hello there" }] }),
});
console.log(await r.text());
```

You should see one JSON document per line, ending with `"type":"done"`.

## Show the words, and add Stop

Replace `src/components/Chat.tsx`:

```tsx title="src/components/Chat.tsx" src="code/Chat.tsx"
```

- `readLines` is the same function the server uses. It works in the browser too.
- `answer += event.text` collects the text, and `setMessages` draws it. The unfinished answer is always the last message.
- `finished` catches a connection that closes without a `done` event.
- `stopRef` holds the `AbortController` for the current request. It is a ref, not state, because changing it should not redraw the screen.
- After Stop, the text that has already arrived stays. It wasn't an error, so nothing is shown in red.
- `tryAgain` goes back to the last question, so a half-finished answer isn't sent to the model.

**Check:** send a sentence with ten or more words and watch it grow. Send `LONG`, press Stop, and look at the stand-in server. It should say something like `stopped after 12 of 200 words`.

That last line is the important one. Stop has to travel the whole way: browser, route, model. If it only stopped the drawing, your computer would keep working on an answer that nobody reads.

## Break it on purpose

Before you add protection, see what happens without it. Send each of these:

| Message | What should happen |
| --- | --- |
| `BUSY` | An error with Try again, and no answer |
| `CRASH` | An error with Try again |
| `MIDWAY one two` | Two words, then an error. The words stay |
| `FLAKY` | An error the first time. It works on the third try |

`FLAKY` is a service that would have worked, if someone had only asked again. You will fix that next.

## Add the limits

You already have `retry.ts`, `rate-limit.ts` and `token-budget.ts` from the lesson. This file creates the counters once, so that they remember earlier requests:

```ts title="src/lib/limits.ts" src="code/limits.ts"
```

Now replace the route with the protected version:

```ts title="src/app/api/chat/route.ts" src="code/route.ts"
```

What is new:

- **The rate limit and the budget** come before the model. Neither one costs anything.
- `Retry-After` tells well-behaved programs when to come back.
- `guess` estimates the input tokens on the high side. Guessing too many is the safe mistake.
- `start` makes a **new** stream for each attempt, and `withRetry` runs only until the first piece arrives.
- `canRetry` accepts `busy` and `failed`. The other kinds can't be fixed by waiting a second.
- `budget.record` is in `finally`, so stopped and failed answers count as well.

:::note{title="Who is the visitor?"}
The code uses the visitor's network address from `x-forwarded-for`. People can share an address, and in some setups they can fake one. Once an app has login, as in the Day 13 project, limit by user instead.
:::

## Test the protection

Restart `npm run dev`, then try these:

| Do this | You should see |
| --- | --- |
| Send `FLAKY` | A normal answer. The stand-in server shows three requests |
| Send `CRASH` | An error, after three requests |
| Send `NOMODEL` | An error, after **one** request |
| Send `hi` again and again, quickly | After about five messages: "You are sending messages too fast" |

Then test the budget. Add `DAILY_TOKENS=300` to `.env.local` and restart. Every message is refused, because an answer could use up to 500 tokens. Remove the line afterwards.

**You're done when** all of these work. If you use Git, commit now. Tomorrow you finish the project.

:::note{title="How this was tested"}
The finished code was tested in a real browser with the stand-in server: growing answers, Stop, a failure halfway, retries and limits. It was not run with a real model.
:::
