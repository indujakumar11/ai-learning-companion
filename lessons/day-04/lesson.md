---
day: 4
title: Server route
minutes: 90
objectives:
  - Explain why the browser must not call the model directly
  - Build a Next.js route that checks a request and calls the model
  - Turn failures into the right status code and a safe message
  - Explain how streaming works, and read a stream without breaking it
summary: The browser calls your route, and your route calls the model. The route checks the request, hides the details, and returns safe errors. Streaming sends the answer in pieces, which can be cut anywhere.
sources:
  - { chapter: 5, pages: 65-79 }
  - { chapter: 6, pages: 80-95 }
checked: 2026-12-24
---

## Introduction

So far your code has run in a terminal. Today you put a server between the browser and the model, using **Next.js**, a framework that lets React pages and server code live in one project.

**Why learn this?** Everything in the browser is visible to the visitor and can be changed by them. The server is the only place where you can keep a secret and enforce a rule.

**Where you meet it.** Every serious AI app has this layer, whatever the framework or model.

This is a full day with two topics: the route itself, then the idea of **streaming**. You will use streaming in your own chat screen on Day 6.

## Simple explanation

### The waiter

In a restaurant, you don't walk into the kitchen. You tell the waiter what you want. The waiter checks that it's on the menu, takes it to the kitchen and brings back the plate. If something burns, the waiter says "I'm sorry, that will take longer". You don't hear about the broken oven.

- **You** are the browser.
- **The waiter** is your server route.
- **The kitchen** is the model.

:::concept{id="route-boundary" title="The route is the only door to the model"}
The browser talks to your route. Your route talks to the model. Addresses, keys, system rules and limits stay on the server.
:::

### Why not call Ollama from the browser?

Ollama on your own computer has no key to steal, so why bother? Three reasons:

1. **It has no password.** To let other people's browsers reach it, you would have to open it to them, and then anyone could use it.
2. **You would lose control.** Your system rules and limits would sit in code that any visitor can change.
3. **It teaches a dangerous habit.** With a paid provider, the same design gives your secret key to every visitor.

### Status codes: the waiter's short answers

| Status | Meaning | Whose problem? |
| --- | --- | --- |
| 200 | Here is your answer | Nobody's |
| 400 | I can't understand that order | The sender's |
| 500 | Something is wrong on our side | Yours |
| 502 | The service behind me failed | The model server's |
| 503 | Too busy, try again soon | Temporary |
| 504 | The service behind me took too long | Temporary |

### Streaming: serve each plate when it's ready

A model writes one token at a time. If you wait for the whole answer, the visitor may stare at an empty screen for half a minute. With **streaming**, each piece is sent as soon as it exists.

The full answer takes about the same time. What changes is the wait for the **first word**.

:::concept{id="first-token" title="Streaming shortens the wait for the first word"}
Streaming doesn't make the model faster. It lets people start reading sooner, and lets them stop early.
:::

## How it works

```flow label="One request through your route"
Browser | POST /api/chat with the messages
Read | Is the body JSON? If not: 400
Check | Does it match the Zod schema? If not: 400
Call | Add the system rules and call Ollama
Fail safely | Log the details, send a safe message
Reply | 200 with the answer
```

### Never trust the request

Your chat screen will send tidy messages. Someone with a terminal can send anything. So the route checks every request with Zod, just as you checked the model's replies yesterday.

The most important rule: **the browser may send only `user` and `assistant` messages.** If it could send `system`, a visitor could rewrite your rules.

A visitor can still invent an `assistant` message and pretend that the model said it. That is one reason why nothing important should depend on what the chat history claims.

### Two versions of every error

An error has two audiences. **You** need the details, so they go in the server log. **The visitor** needs to know what to do next. Model names, addresses and stack traces are no use to them, and could help an attacker.

:::concept{id="safe-errors" title="Details in the log, a safe message to the visitor"}
Decide the visitor's message from the *kind* of error. Never send the original error text to the browser.
:::

### What a stream looks like

With `stream: true`, Ollama sends one small JSON document per line. This format is called **NDJSON**, short for newline-delimited JSON:

```text
{"message":{"role":"assistant","content":"A token"},"done":false}
{"message":{"role":"assistant","content":" is"},"done":false}
{"message":{"role":"assistant","content":""},"done":true,"done_reason":"stop"}
```

There are **two hops**: from the model to your server, and from your server to the browser. Both must stream. If one of them collects everything first, the visitor waits for the whole answer.

### The trap: pieces are not lines

The network doesn't know about your lines. It delivers bytes in pieces of any size. One piece may hold two and a half lines, or stop in the middle of an emoji.

```flow label="How to read a stream safely"
Piece arrives | Some bytes, cut anywhere
Decode | Turn bytes into text, and keep half-finished characters for later
Add | Join the text to whatever was left over
Split | Take out every complete line
Keep | The unfinished last line waits for the next piece
```

:::concept{id="stream-pieces" title="A piece can be cut anywhere"}
Never run `JSON.parse` on a raw piece of a stream. Collect complete lines first, then parse them.
:::

### An error after 200

The status code is sent before the first piece. If the model fails halfway through, the 200 has already gone. So a streamed failure arrives **inside the stream**, as a line such as `{"error":"..."}`. You will handle this on Day 6.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The key in the bundle.** A developer puts a provider key in a variable that starts with `NEXT_PUBLIC_`. Next.js copies it into the browser code. Anyone who opens the developer tools can now spend that money.

**The helpful error message.** A site shows the raw error: `model 'support-v2' not found at 10.0.3.7`. A visitor learns the model's name and an internal address, and still doesn't know what to do.

**A stream that isn't one.** The answer appears word by word on a laptop. After it goes live, it arrives all at once. A proxy between the server and the browser was collecting the pieces first.

## Build it

### 1. Create the project

This project will grow until Day 7. Make it next to `ai-day-1`, not inside it.

```powershell title="PowerShell"
npx create-next-app@latest ai-chat --ts --app --src-dir --no-tailwind --eslint --import-alias "@/*" --use-npm --yes
cd ai-chat
npm install zod server-only
npm install --save-dev tsx
mkdir scripts, src/lib, src/app/api/chat
```

`@/lib/...` is a short way to write `src/lib/...` from any file.

### 2. A stand-in for Ollama

You need a model that fails when you ask it to. Real ones won't. This small program answers in Ollama's format, but only repeats your message. Save it as it is. You don't need to study it today.

```js title="scripts/fake-ollama.mjs" src="code/fake-ollama.mjs"
```

Start it in its own terminal and leave it running:

```powershell title="PowerShell, terminal 1"
node scripts/fake-ollama.mjs
```

Create `.env.local` in the project's main folder, so the app uses the stand-in:

```text title=".env.local"
OLLAMA_HOST=http://localhost:4010
```

To use your real model later, delete that line and restart the app. Git already ignores this file.

### 3. Say what a request may contain

```ts title="src/lib/chat-rules.ts" src="code/chat-rules.ts"
```

```ts title="src/lib/chat-schema.ts" src="code/chat-schema.ts"
```

**What each part does**

- `strictObject` refuses extra fields, so nobody can add something you didn't plan for.
- `MAX_MESSAGES` and `MAX_CHARS` stop one request from being huge.
- `refine` checks that the last message is from the user. The `?.` matters: this check can run on an empty list too.
- The two limits have their own file because the browser needs them as well, and it shouldn't have to download Zod to get two numbers.

### 4. Name the ways it can fail

```ts title="src/lib/llm-error.ts" src="code/llm-error.ts"
```

**What each part does**

- `LlmError` is an error with a `kind`, so the rest of the code never has to read error text.
- `errorFromStatus` turns Ollama's status codes into kinds.
- `SAFE` is a table with one safe answer for each kind. A missing model says "on our side", because the visitor can't fix it.

### 5. The model file

```ts title="src/lib/llm.ts" src="code/llm.ts"
```

**What's new since Day 3**

- `import "server-only"` stops the build if browser code ever imports this file.
- The system rules live here, where visitors can't change them.
- `AbortSignal.any([...])` stops the call when the first of two things happens: the visitor leaves, or two minutes pass.

### 6. The route

```ts title="src/app/api/chat/route.ts" src="code/route.ts"
```

**What each part does**

- The file's place gives the address: `app/api/chat/route.ts` answers at `/api/chat`. Exporting a function called `POST` handles POST requests.
- `await request.json()` throws if the body isn't JSON, so it has its own `try`.
- `request.signal.aborted` means the visitor has gone. Nobody will read the reply. 499 is an unofficial code for that case, and it keeps your logs clear.
- `console.error` writes to the **server's** terminal, not to the browser.

### 7. Try it from outside

```js title="scripts/try-route.mjs" src="code/try-route.mjs"
```

Start the app in a second terminal, and run the script in a third:

```powershell title="PowerShell, terminal 2"
npm run dev
```

```powershell title="PowerShell, terminal 3"
node scripts/try-route.mjs
```

```text
a normal question: 200 {"reply":"You said: What is a token?","cutOff":false}
a forged system message: 400 {"error":"The request was not in the expected shape."}
an empty list: 400 {"error":"The request was not in the expected shape."}
a busy model: 503 {"error":"The AI service is busy. Please try again in a moment."}
a missing model: 500 {"error":"Something went wrong on our side."}
```

Now look at terminal 2. The full details are there, and only there.

:::note{title="Your app may be visible on your network"}
`npm run dev` prints a "Network" address, which other devices on your Wi-Fi may be able to open. That is handy for testing on your phone. On a network you don't trust, run `npm run dev -- -H 127.0.0.1` so that only your computer can reach it.
:::

### 8. Read a stream safely

Save the reader, then a program that attacks it:

```ts title="src/lib/read-lines.ts" src="code/read-lines.ts"
```

```ts title="scripts/stream-demo.ts" src="code/stream-demo.ts"
```

```powershell title="PowerShell"
npx tsx scripts/stream-demo.ts
```

```text
Raw pieces: [ '{"text":"Hi "}\n{"tex', 't":"😀"}\n{"done":true}\n' ]
Whole lines: [ '{"text":"Hi "}', '{"text":"😀"}', '{"done":true}' ]
Same lines for all 46 possible cuts.
```

**What each part does**

- `async function*` is a function that can hand back values one at a time, while it is still working. You read them with `for await`.
- `decode(value, { stream: true })` remembers half a character until its other bytes arrive. An emoji is four bytes, so a cut can fall inside one.
- `rest = lines.pop()` keeps the last, unfinished line for the next piece.
- `finally` runs even if the reader stops early. It tells the sender to stop as well.

:::note{title="How this was tested"}
Every result on this page came from running the code with the stand-in server. It was not run with a real model.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| 502 for every question | Is terminal 1 still running? Is `OLLAMA_HOST` right? |
| A change to `.env.local` does nothing | Restart `npm run dev`. A variable already set in your terminal also wins over the file |
| 404 for `/api/chat` | The file must be exactly `src/app/api/chat/route.ts` |
| 405 | You sent GET. This route only answers POST |
| "server-only cannot be imported" | A browser file imports server code. Move the shared part to its own file |

## Exercise

**The problem.** Add a translator at `/api/translate`. The visitor sends some text and a language.

**Your task**

1. Accept `text` (up to 1,000 characters) and `language` (Hindi, Tamil or French only).
2. Refuse everything else with 400.
3. Treat the text as data, using what you learned on Day 2.
4. Reuse `chat` and `toSafeError`.

**Expected result.** A request for Tamil gives 200. A request for Klingon gives 400. Text containing `</text>` can't close your tag.

**A way to start.** Copy the chat route. Change the schema first, and leave the rest until the 400 cases work.

:::hint{title="Hint 1: the schema"}
`z.enum(["Hindi", "Tamil", "French"])` for the language. Put the schema in its own file, like `chat-schema.ts`.
:::

:::hint{title="Hint 2: calling chat"}
`chat` takes a list of messages. Build one `user` message that holds your instruction and the tagged, escaped text.
:::

:::solution{title="Show the solution"}
```ts title="src/lib/translate-schema.ts" src="code/translate-schema.ts"
```

```ts title="src/app/api/translate/route.ts" src="code/translate-route.ts"
```

`request.json().catch(() => null)` is a shorter way to handle bad JSON. `null` then fails the schema, so both problems end in the same 400.

`chat` also sends the system rules for a React helper. They do little harm here, but a real app would let each route pass its own rules.
:::

**Want more?** Put `import "@/lib/llm"` in a file that starts with `"use client"`, and run `npm run build`. Read the error, then undo it. You have just seen your safety net work.

## Revision

**Remember these five things**

1. Browser → your route → model. Never browser → model.
2. Check every request. Only the server writes system messages.
3. Log the details. Send the visitor a safe message and the right status.
4. Streaming shortens the wait for the first word, and needs both hops to stream.
5. A piece of a stream can be cut anywhere. Collect whole lines before you parse.

**Key words**

| Word | Meaning |
| --- | --- |
| Route handler | A server function that answers one address in Next.js |
| Status code | A number that says how a request went |
| Environment variable | A setting kept outside the code |
| Streaming | Sending a reply in pieces as it is made |
| NDJSON | One JSON document per line |
| Proxy | A server that passes traffic between two others |

**Before Day 5, make sure you can**

- say where the system rules live, and why
- choose between 400, 500 and 503 for a given failure
- explain why `JSON.parse(piece)` works in a quick test and fails in real use

**Do this now:** keep the project. Tomorrow you give it a face. Add three lines to your log.
