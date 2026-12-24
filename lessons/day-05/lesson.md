---
day: 5
title: Chat UI
minutes: 85
objectives:
  - Build a chat screen with clear waiting and error states
  - Keep a visitor's message when a request fails, and offer another try
  - Build the same screen with the AI SDK and explain what it does for you
  - Explain the difference between UI messages and model messages
summary: Show what is happening with one status value, never lose the visitor's message, and use the AI SDK when its ready-made parts are worth the extra dependency.
sources:
  - { chapter: 7, pages: 96-107 }
checked: 2026-12-24
---

## Introduction

Your route works, but only from a terminal. Today you give it a screen.

You will build it **twice**. The first version uses plain React, so that you can see every moving part. The second uses the **AI SDK**, a popular library that does much of the same work for you.

**Why learn this?** A model call is slow and sometimes fails. Many weak AI apps are weak here: a frozen screen, a lost message, an error that says nothing.

**Where you meet it.** Chat windows, "summarise this" buttons, search boxes with written answers. Anything that waits for a model has the same states.

## Simple explanation

### A lift with no lights

You press the button for a lift. Nothing lights up. Did it work? You press again, and then you take the stairs.

A chat screen without a waiting state feels the same. People press Send three times, and your server gets three requests.

### The four moments

Every request to a model goes through some of these:

| Moment | What the visitor should see |
| --- | --- |
| Ready | An empty box and a Send button |
| Waiting | "Thinking…", and Send switched off |
| Streaming | Words appearing, and a Stop button |
| Error | What happened, and a way to try again |

You need three of them today. Streaming comes to your own version tomorrow.

:::concept{id="one-status" title="One status value, not several booleans"}
Keep a single `status` such as `"ready" | "waiting" | "error"`. With separate `isLoading` and `isError` flags, both could be true at once, and your screen would contradict itself.
:::

### Never lose the visitor's words

Someone writes three careful paragraphs, and the request fails. If the text disappears, so does the visitor. So the message goes on the screen **before** the request starts, and stays there if it fails. A "Try again" button then sends the same history again.

### What a library gives you

A hook called `useChat` from the AI SDK keeps the messages, tracks the status, reads the stream, and can stop or repeat an answer. It's a bit like using a data-fetching library in place of your own `useEffect` and `fetch`.

You write less code, but you depend on someone else's design and have to keep up with its changes.

## How it works

### The state of your own chat

```flow label="What happens after Send"
Add the message | It appears at once, before any request
Waiting | Send is switched off, so no double requests
Reply | 200: add the answer and return to ready
Failure | Show the safe message from the server, and keep the history
Try again | Send the same history once more
```

The browser holds the history and sends it every time, because the model remembers nothing (Day 1).

### Two kinds of failure

`fetch` behaves in a way that surprises many people. It **doesn't** throw when the server answers with 400 or 500. It throws only when there is no answer at all.

```ts
const response = await fetch("/api/chat", options); // throws if the server can't be reached
if (!response.ok) { /* the server answered, but with an error status */ }
```

:::concept{id="check-ok" title="Always check response.ok"}
A failed status is still an answer. Without this check, your code will treat an error message as a reply.
:::

### UI messages and model messages

A screen needs more than a model does. The AI SDK therefore uses two types:

- **`UIMessage`** is for the screen. It has an `id`, a role and a list of `parts`: text, files, tool results and more.
- **`ModelMessage`** is for the model. It holds only what the model should read.

The screen keeps UI messages, and the server converts them just before the call. This is like your database row and your component props: related, but not the same.

:::concept{id="ui-vs-model" title="What you show is not what you send"}
Keep the screen's messages for the screen. Convert and check them on the server before anything reaches the model.
:::

### The AI SDK's path

```flow label="The same trip, with the AI SDK"
useChat | Keeps the messages and the status in the browser
Transport | Sends the UI messages to your route
Validate | safeValidateUIMessages checks their shape
Your rules | You decide which roles, parts and sizes are allowed
streamText | Calls the model and streams the reply
Response | The stream goes back to useChat, which updates the screen
```

Checking the shape is not the same as deciding what to allow. The SDK's check accepts a `system` message, because it is a valid message. Refusing it is **your** job.

### It retries without telling you

By default, `streamText` tries again up to two times when a call fails in a way that might pass. That means **three requests** for one question. It's useful, but you need to know about it before you add retries of your own tomorrow.

### Which one should you choose?

| | Your own code | AI SDK |
| --- | --- | --- |
| Lines to write | More | Fewer |
| Dependencies | None | Several packages |
| Changing provider | You edit your wrapper | You change one line |
| Tools and agents | You build them | Built in |
| Understanding a bug | It's all your code | You need to know the library |

Both are respectable. For your first project you will continue with your own version, because it teaches you more.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The triple refund.** A chat stays silent for 20 seconds. The customer presses Send three times, and three requests for a refund go out. Switching the button off during the wait prevents this.

**"An error occurred".** A learner types a question that is too long. The screen says only "Error". A better message is "Please keep messages under 4,000 characters", with the text still in the box.

**The first question of the day.** A local model has to load into memory, so the first answer may take a minute. The screen shows "Thinking…" and nothing else, and people think it's broken. A second message after ten seconds fixes that. You will build it in today's exercise.

## Build it

Carry on in `ai-chat`. Keep the stand-in server running in one terminal and `npm run dev` in another.

### 1. Your own chat screen

Create the folder `src/components`, then this file:

```tsx title="src/components/Chat.tsx" src="code/Chat.tsx"
```

**What each part does**

- `"use client"` marks code that runs in the browser. It needs state and clicks.
- `import type { ChatMessage }` brings in only a type, which disappears when the code is built. Zod stays on the server.
- `history.slice(-MAX_MESSAGES)` sends the newest 20 messages, because the route refuses more.
- `.catch(() => null)` covers an error page that isn't JSON.
- `error instanceof TypeError` is how you recognise "no answer at all".
- `role="log"`, `role="status"` and `role="alert"` let a screen reader announce new messages, waiting and errors.
- `{message.content}` is escaped by React, so HTML in an answer shows up as harmless text.

Show it on the home page and add a few styles. Replace both files completely:

```tsx title="src/app/page.tsx" src="code/page.tsx"
```

```css title="src/app/globals.css" src="code/globals.css"
```

You can delete `src/app/page.module.css`. Nothing uses it now.

### 2. Test the unhappy paths

Open `http://localhost:3000` and try these with the stand-in server:

| Do this | You should see |
| --- | --- |
| Send `hello` | "Thinking…", then "You said: hello" |
| Send `BUSY` | "The AI service is busy", your message still there, and Try again |
| Send `NOMODEL` | "Something went wrong on our side" |
| Stop `npm run dev`, then send something | "Could not reach the server" |

Most of the work in a chat screen is in the last three rows.

### 3. The same screen with the AI SDK

```powershell title="PowerShell"
npm install ai @ai-sdk/react @ai-sdk/openai-compatible
mkdir src/app/api/chat-sdk, src/app/sdk
```

Ollama also offers a second set of addresses under `/v1` that copy OpenAI's format. The SDK's `openai-compatible` package can talk to those.

```ts title="src/app/api/chat-sdk/route.ts" src="code/sdk-route.ts"
```

**What each part does**

- `createOpenAICompatible` describes where the model is. To change provider, you change this.
- `safeValidateUIMessages` checks the shape. `allowed` then applies your own policy: roles, sizes, and text only.
- `instructions` holds the system rules, so they stay on the server.
- `convertToModelMessages` turns screen messages into model messages. It needs `await`.
- `maxOutputTokens` limits the answer, and `abortSignal` stops the model when the visitor leaves.
- `reasoningEffort: "none"` asks a thinking model not to think first. It does the job of `think: false`.
- `onError` chooses what the visitor sees. The full error goes to the log.

```tsx title="src/components/SdkChat.tsx" src="code/SdkChat.tsx"
```

```tsx title="src/app/sdk/page.tsx" src="code/sdk-page.tsx"
```

**What each part does**

- `useChat` returns the messages, the status and the actions. Notice that it does **not** look after the text box. You do that.
- `status` is one of `submitted`, `streaming`, `ready` or `error`: the four moments from earlier.
- An answer is a list of `parts`, so you go through them and draw the text ones.
- `stop()` ends the answer early, and `regenerate()` asks for a new one.

### 4. Compare them

Open `http://localhost:3000/sdk` and send `LONG`. Words arrive one by one, and Stop works. Your own version can't do that yet.

Now send `CRASH` and look at the stand-in server's terminal. There are **three** requests for one message. Those are the automatic retries.

:::note{title="How this was tested"}
Both screens were tested in a real browser with the stand-in server: sending, waiting, errors, trying again and Stop. They were not run with a real model.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `useState` only works in a Client Component | Add `"use client"` at the top of the file |
| Nothing appears in the SDK version | Draw `message.parts`. There is no `message.content` |
| An error from `convertToModelMessages` | Add the missing `await` |
| Code from an older tutorial doesn't work | The SDK changed a lot between versions. This lesson uses `ai` version 7 |

## Exercise

**The problem.** The first answer of the day can take a minute while the model loads. "Thinking…" isn't enough.

**Your task.** Write a `Waiting` component for `Chat.tsx`:

1. Show "Thinking…" at first.
2. After 10 seconds, change it to "Still working. The first answer can take a minute."
3. Start from the beginning for every new question.
4. Leave no timer running after the answer arrives.

**Expected result.** A quick answer never shows the second message. For testing, change 10 seconds to 300 milliseconds and watch it switch.

**A way to start.** Ask how long this component exists. If React removes it when the answer arrives, some of the rules take care of themselves.

:::hint{title="Hint 1: when does it appear?"}
`{status === "waiting" && <Waiting />}` creates a new component for each wait, with fresh state. That covers rule 3.
:::

:::hint{title="Hint 2: cleaning up"}
A function returned from `useEffect` runs when the component is removed. That is the place for `clearTimeout`.
:::

:::solution{title="Show the solution"}
```tsx title="src/components/Waiting.tsx" src="code/Waiting.tsx"
```

In `Chat.tsx`, import it and replace the "Thinking…" line:

```tsx title="src/components/Chat.tsx (one line)"
{status === "waiting" && <Waiting />}
```

The empty list `[]` means that the timer starts once, when the component appears. `Chat` doesn't need to know about it at all.
:::

**Want more?** Add a "New chat" button and a counter that shows how many characters are left. In the SDK version, clear the chat with `setMessages([])`.

## Revision

**Remember these five things**

1. Show the visitor's message at once, and keep it if the request fails.
2. Use one status value, so the screen can't contradict itself.
3. `fetch` doesn't throw for 400 or 500. Check `response.ok`.
4. UI messages are for the screen. The server checks and converts them for the model.
5. A library saves code, but you must know what it does by itself, such as retrying.

**Key words**

| Word | Meaning |
| --- | --- |
| Client component | A React component that runs in the browser |
| `useChat` | The AI SDK hook that manages a chat |
| Transport | The part of the SDK that sends messages to your route |
| `UIMessage` | A message as the screen needs it |
| `ModelMessage` | A message as the model needs it |
| `regenerate` | Ask again for the last answer |

**Before Day 6, make sure you can**

- list the four moments of a request and what each should show
- explain why the SDK sent three requests for one question
- give one reason for the SDK, and one for your own code

**Do this now:** add three lines to your log. Tomorrow is a 4-hour day. Plan two sessions with a break.
