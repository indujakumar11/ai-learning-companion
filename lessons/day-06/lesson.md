---
day: 6
title: Streaming chat
minutes: 80
objectives:
  - Decide which failures are worth retrying, and wait sensibly between tries
  - Protect a model with rate limits, a daily budget and a circuit breaker
  - Explain where the cost of a model call comes from and how to reduce it
  - Stream an answer to the page and stop it on demand (in the project build)
summary: Retry only failures that can pass, with growing random waits and a limit. Cap input, output and use per visitor. Streaming sends text early, and Stop must reach the model.
sources:
  - { chapter: 8, pages: 108-129 }
  - { chapter: 9, pages: 130-154 }
checked: 2026-12-24
---

## Introduction

Today is a 4-hour day in two parts. First comes this lesson, on what to do when a model fails and how to keep its cost under control. Then comes a **project build**, where you add streaming, a Stop button and these protections to your chat. The build saves each step, so you can take breaks.

**Why learn this?** A model call is slower, less reliable and more expensive than most requests in a web app. All three can hurt you at once: a slow service makes people press again, which makes it slower.

### Streaming in one minute

You met streaming on Day 4 and used it through a library on Day 5. Check that you still remember these:

- Each piece is sent as soon as it exists, so the **first word** comes sooner.
- There are two hops, and both must stream.
- A piece can be cut anywhere, so collect whole lines before you parse.
- Once the 200 has been sent, an error must travel **inside** the stream.

If one of these feels unclear, read "How it works" on Day 4 again before the build.

## Simple explanation

### The busy phone line

You call a doctor and the line is busy. You could redial every second, but so could everyone else, and the line would never be free. You could wait a while, then a bit longer, and give up after a few tries. That is polite retrying.

If you dialled a wrong number, though, redialling is pointless. The number stays wrong.

:::concept{id="what-to-retry" title="Retry what can pass, never your own mistake"}
Busy, broken for a moment, not answering: these may work next time. A bad request or a missing model will fail every time until **you** fix it.
:::

### Wait longer each time, with some luck

**Backoff** means that each wait can be twice as long as the last: up to 0.5 s, 1 s, 2 s. **Jitter** means choosing a random time within that limit.

Why random? Imagine that a service fails for a moment and 1,000 apps all retry exactly one second later. They knock it over again, together. Random waits spread them out.

### The fuse box

When something is badly wrong, a fuse cuts the power, so that the house doesn't burn. A **circuit breaker** does this for a service. After several failures in a row, it stops calling for a while and fails at once. Then it lets one call through, to see whether things are better.

### The bucket of tickets

Each visitor has a small bucket with five tickets. A message costs one ticket, and a new one drops in every few seconds. Short bursts are fine. A flood is not. This is called a **token bucket**. Those "tokens" have nothing to do with the model's tokens.

### Nothing is free

With Ollama you don't get a bill, but every answer uses your computer's time, memory and electricity. With a paid service, a mistake in a loop can cost real money overnight. The same limits protect you in both cases.

## How it works

### Sort the failure first

| Failure | Retry? | Why |
| --- | --- | --- |
| Busy (429 or 503) | Yes, after waiting | It may pass |
| Server error (500, 502) | Yes, a few times | It may pass |
| Timeout | Usually not, for a chat | The visitor has already waited a long time |
| Bad request (400) | No | It will fail in the same way |
| Model missing (404) | No | You must download it |
| Ollama not running | No, for a chat | Someone has to start it |
| The visitor pressed Stop | Never | Nobody wants the answer now |

### Add up the worst case

```text
total wait = every attempt + every pause between them
```

With a 60-second timeout and three attempts, someone could wait more than **three minutes** to see an error. Choose the timeout and the number of attempts together.

:::concept{id="one-retry-layer" title="Only one layer should retry"}
If a library makes 3 attempts and your own code also makes 3, one question can cause 9 requests. Choose one place to retry, and switch it off everywhere else.
:::

If a busy service sends a `Retry-After` header, wait at least that long. It knows better than your formula does.

### Streaming changes the rule

Before the first word, a retry is invisible. **After** the first word, a retry would start the answer again, and the visitor would see it twice. So retry only until the first piece arrives. After that, keep the text, show the error and offer "Try again".

### The circuit breaker

```flow label="The three states of a circuit breaker"
Closed | Normal. Calls go through and failures are counted
Open | Too many failures in a row. Fail at once, without calling
Trial | After a pause, let a call through
Closed again | If it works. If it fails, open again
```

Count only failures of the **service**. If one visitor's bad requests could open the breaker, that visitor could switch off the app for everyone.

### Where the cost comes from

```text
time ≈ input tokens ÷ reading speed + output tokens ÷ writing speed
```

Writing is much slower than reading, because output is made one token at a time. Three things quietly raise the cost:

1. **History.** The whole chat is sent again on every turn, so turn 10 includes turns 1 to 9.
2. **Thinking.** Hidden reasoning is output too.
3. **Long system rules.** They are read on every call.

### Five limits, cheapest first

```flow label="Checks before the model is called"
Size and shape | Refuse huge or odd requests
Rate limit | Too many messages from one visitor: 429
Daily budget | The whole app has used its tokens for today: 503
Output limit | num_predict caps the length of the answer
Log | Record tokens and time after every call
```

:::concept{id="cap-everything" title="Check the limits before the call"}
A limit that you check after the model has answered has already cost you the answer. Put the cheap checks first and the model last.
:::

**Limits kept in memory are weak.** They reset when the server restarts, and two servers each count separately. That's fine for learning and for a single server. For more than that, keep the counts in a shared store such as Redis.

### Ways to pay less

- Use the smallest model that passes your tests.
- Ask for shorter answers, and set `num_predict` to match.
- Send less history. You will add this on Day 7.
- Shorten the system rules.
- Store answers to questions that many people ask in the same words.

### Two ideas from paid services

You can't use these with Ollama, but they come up in interviews.

- **Prompt caching.** The provider remembers the beginning of a prompt for a short time. If the next request starts with **exactly** the same text, that part costs much less. So put the fixed rules first and changing text last. A date on the first line would break it every time.
- **Batch processing.** You send many requests together and collect the results later, often at a lower price. It suits overnight jobs, not a person who is waiting.

:::note{title="No prices here"}
The book lists prices from December 2026. Prices change often, so look at your provider's own price page, and keep the numbers in one dated file in your code.
:::

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The nine-times bug.** A team wraps a library in its own retry code, without knowing that the library already retries. On a bad day, their traffic to the provider is nine times higher than normal, and they are blocked for sending too much.

**The weekend loop.** A component calls the model inside an effect that runs again and again. Nobody notices until Monday. A daily budget would have stopped it on Saturday morning.

**The slow tenth question.** A chat is quick at first and slow after ten questions. Nothing is broken. The history has grown, and the model reads all of it each time.

## Build it

These two small programs need no model. The streaming work is in the **Project build** at the end of the lesson. Carry on in `ai-chat`.

### 1. A polite retry

```ts title="src/lib/retry.ts" src="code/retry.ts"
```

**What each part does**

- `job` is the work to try. It is passed in, so the same helper works for anything.
- `shouldRetry` decides whether an error is worth another try. The helper itself knows nothing about models.
- `2 ** (attempt - 1)` doubles: 1, 2, 4. `Math.min` stops the wait from growing past `maxMs`.
- `random() * longest` is the jitter: any time from zero up to the limit.
- `throw error` passes on the original error when it gives up.
- `sleep` and `random` can be replaced, so a test never has to wait or depend on luck.

### 2. Watch it work

```ts title="scripts/retry-check.ts" src="code/retry-check.ts"
```

```powershell title="PowerShell"
npx tsx scripts/retry-check.ts
```

```text
Fails twice, then works: 3 calls, waits [250,500], answer
Never works: 3 calls, waits [250,500], gave up: busy
Our own mistake: 1 calls, waits [], gave up: busy
```

The first case shows a visitor who never knew that anything went wrong. The second shows the limit doing its job. The third shows one call and no waiting, because a retry could not have helped.

### 3. A bucket for each visitor

```ts title="src/lib/rate-limit.ts" src="code/rate-limit.ts"
```

**What each part does**

- It needs no timer. When a visitor returns, it works out how many tickets they have earned since last time.
- `Math.min(this.burst, ...)` stops the bucket from overflowing. A week away doesn't earn a week of messages.
- It returns the **seconds to wait**, which goes straight into the message and the `Retry-After` header.
- `buckets.size >= 1000` keeps the memory small, even if someone invents thousands of addresses.

### 4. A budget for the whole app

```ts title="src/lib/token-budget.ts" src="code/token-budget.ts"
```

It counts **tokens**, not money. A local model costs nothing per token, so a budget in dollars would stay at zero and never stop anyone.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| One failure causes nine requests | Two layers are retrying. Keep one |
| People wait minutes for an error | Lower the timeout or the number of attempts |
| Everyone is limited together | They share one address. Limit by user account once you have login |
| Limits forget everything | They are in memory, and the server restarted |

## Exercise

**The problem.** The model server is down for ten minutes. Every visitor waits through three attempts before they see an error, and your server is busy doing nothing useful.

**Your task.** Write a `CircuitBreaker` class in `src/lib/breaker.ts`:

1. The constructor takes `maxFailures`, `coolDownMs` and a clock, `now`.
2. `canCall()` says whether a call is allowed.
3. `failed()` counts a failure. `succeeded()` resets the count.
4. After `maxFailures` in a row, `canCall()` is false until the pause is over.
5. If the call after the pause fails, the breaker opens again at once.

Then test it with a pretend clock, so that nothing waits.

**Expected result.** With 3 failures and a pause of 1,000 ms: open after the third failure, a trial at 1,000 ms, and open again straight away if the trial fails.

**A way to start.** Write down what the class must remember between calls. Two numbers are enough.

:::hint{title="Hint 1: the two numbers"}
How many failures in a row, and the time when it last opened.
:::

:::hint{title="Hint 2: opening again"}
Don't reset the count when the pause ends. If it is still at the limit, a single new failure opens the breaker again.
:::

:::hint{title="Hint 3: the pretend clock"}
`let time = 0` and `new CircuitBreaker(3, 1000, () => time)`. Now `time = 1000` moves the clock.
:::

:::solution{title="Show the solution"}
```ts title="src/lib/breaker.ts" src="code/breaker.ts"
```

```ts title="scripts/breaker-check.ts" src="code/breaker-check.ts"
```

```text
All breaker checks passed.
```

After the pause, this version lets **every** call through until one of them fails. A stricter one would allow a single trial and hold the others back. For one small server, the simple version is enough.

Your own chat doesn't need a breaker yet. It earns its place when many people use a service that can be down for a while.
:::

**Want more?** Design a **fallback**: when the main model stays busy, try a smaller one once, and tell the visitor. Decide whether a rescued answer should count as a failure for the breaker, and write down why.

## Revision

**Remember these five things**

1. Retry failures that can pass. Never retry your own mistakes, or an answer the visitor stopped.
2. Wait longer each time, add randomness, and set a limit.
3. Only one layer should retry. Once text is on the screen, don't retry at all.
4. Check cheap limits first and call the model last.
5. Cost comes from tokens. History, thinking and long rules add to it on every call.

**Key words**

| Word | Meaning |
| --- | --- |
| Backoff | Waiting longer after each failed try |
| Jitter | Randomness added to a wait |
| Circuit breaker | Stops calling a service that keeps failing |
| Token bucket | Allows short bursts but limits the average rate |
| Rate limit | The most requests allowed in a period |
| Prompt caching | A paid-service discount for a repeated beginning |

**Before Day 7, make sure you can**

- say whether to retry a 400, a 503 and a missing model
- explain why jitter helps
- explain why a retry after the first word is a bad idea

**Do this now:** open the **Project build** below and start with step 1.
