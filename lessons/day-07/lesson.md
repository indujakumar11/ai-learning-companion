---
day: 7
title: "Project 1: finish the streaming chat"
minutes: 60
objectives:
  - Explain a streaming chat from the browser to the model and back
  - Show a model's answer without running anything inside it
  - Choose five tests that protect the important behaviour
  - Write a README that a stranger can follow
summary: A finished chat checks requests in order of cost, handles errors before and during the stream, cancels all the way, draws answers as data, and is honest about what was tested.
sources:
  - { chapter: 27, pages: 543-596 }
checked: 2026-12-24
---

## Introduction

Your chat streams, stops and protects itself. Today you finish it and make it something you can show to other people.

Finishing means: long chats still work, a reload doesn't lose the conversation, answers look right, five tests guard the important parts, and a README explains it.

**Why does this matter?** Many people can make a demo that works once. In interviews, you stand out by explaining what happens when something fails, and what you did **not** test.

The lesson is short, because most of the day belongs to the **Project build** at the end.

:::correction{title="One change from the book"}
The book starts a new project here. You will finish the one you have been building since Day 4, because it already contains the same ideas: checked requests, limits, safe errors and streaming.
:::

## Simple explanation

### A letter from a stranger

A model's answer is a letter from a stranger. You can read it aloud. You would not follow instructions in it, or plug in a device that came with it.

On a web page, "following instructions" means treating the answer as HTML. If the answer contains `<img src=x onerror=...>` and you insert it as HTML, the browser runs it. Where could such text come from? From a visitor's message, a web page or a PDF that the model was asked to read.

:::concept{id="output-is-data" title="Draw the answer as data, never as HTML"}
Split the answer into parts and let React draw each one as text. Never pass a model's answer to `dangerouslySetInnerHTML`.
:::

### Packing a small suitcase

The model's window is a suitcase with a fixed size. For a long trip you can't take everything, so you pack the newest things first and leave the oldest at home. That is **trimming**. The visitor still sees the whole chat. Only the model gets the shorter version.

### A README is a doorbell

Someone visits your project for one minute. Can they tell what it does, and start it? If not, they leave, and your good code goes unread.

## How it works

### The whole trip

This is worth learning by heart. "Explain how a streaming chat works" is a common interview question.

```flow label="One message, from start to finish"
Browser | Sends the newest messages to your route
Cheap checks | Size, JSON, shape, rate limit, daily budget
Trim | Keep the newest messages that fit
Call the model | Wait for the first piece, and retry if it is busy
Stream | Pass each piece on as an event
Browser | Joins the pieces into whole lines and adds the text
Done | Show the token counts and save the chat
```

### Errors have two phases

| When | How the browser hears about it |
| --- | --- |
| Before the first piece | A real status, such as 503, with a JSON message |
| After the first piece | An `error` event inside the stream, because 200 has already been sent |

:::concept{id="two-phases" title="Wait for the first piece before you reply"}
Most failures happen at the start: the model is missing, busy or switched off. If you wait for the first piece, those failures still get an honest status code.
:::

### Stop must travel the whole way

```flow label="What happens when someone presses Stop"
Browser | abort() ends the fetch
Your route | The stream is cancelled
Your request to Ollama | Is aborted as well
Model | Stops writing, and your computer goes quiet
```

:::concept{id="cancel-chain" title="Cancelling is a chain"}
If one link is missing, the screen stops but the work carries on. Closing the tab starts the same chain as pressing Stop.
:::

### Server-sent events

Your stream uses one JSON document per line. The book's version uses **server-sent events** (SSE), a standard text format in which a blank line ends each event:

```text
event: text
data: {"type":"text","text":"Hello"}

event: done
data: {"type":"done"}
```

Browsers have a built-in reader for SSE called `EventSource`, but it can only send GET requests. A chat sends its messages with POST, so you read the stream yourself in both formats, and the hard part is the same: a piece can be cut anywhere.

You have already used SSE. Open `/sdk`, send a message, and look at the response in your browser's Network tab.

### What five tests should cover

Test the parts that are easy to get wrong and expensive when they are:

1. The stream reader gives the same lines wherever the data is cut.
2. Bad requests are refused, including a forged `system` message.
3. Trimming keeps the newest message and starts with a question.
4. The rate limiter allows a burst, then makes the visitor wait.
5. No error message reveals a model name or an address.

None of them needs a model, so they give the same result every time and finish in under a second.

:::concept{id="honest-tests" title="Say what your tests don't cover"}
These tests prove that your **code** behaves. They say nothing about whether the model's answers are any good. That needs a different kind of test, which you will build on Day 14.
:::

### Putting it online

Your app can run on a hosting service. Your model can't come with it, because `localhost` on the host's computer is not **your** computer. You have three choices:

- keep it on your own computer, which is fine for learning and for a recorded demo
- rent a server that is strong enough to run Ollama
- use a paid provider, with its key in the host's settings

Never open Ollama's port 11434 to the internet. It has no password.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The poisoned review.** A shop's assistant summarises product reviews. One review contains HTML that loads an image from an attacker's server. The page inserts the summary as HTML, so every visitor's browser contacts that server. Drawing the text as data would have made it harmless.

**The chat that breaks on question 21.** The browser sends the whole history, and the server refuses more than 20 messages. It works in every short demo and fails for the most loyal users. Sending only the newest messages, and testing a long chat, prevents it.

**The project nobody could start.** A candidate shares a clever app. The README says "AI chat app" and nothing else. The interviewer can't run it and moves on.

## Build it

Before the project, look at two small pieces on their own. Neither needs a model. Carry on in `ai-chat`.

### 1. Trim the history

```ts title="src/lib/history.ts" src="code/history.ts"
```

**What each part does**

- It starts at the newest message and walks backwards while the next one still fits.
- The newest message always stays, even if it is too long by itself. Without it, there is no question.
- If the oldest message left is an answer, it is dropped. An answer without its question only confuses the model.
- 8,000 characters is about 3,200 tokens by the cautious rule from Day 1. With 500 for the answer, it fits in a window of about 4,000.

### 2. Split an answer into parts

Models often write code between lines of three backticks. This turns one long text into a list that React can draw:

```ts title="src/lib/answer-parts.ts" src="code/answer-parts.ts"
```

**What each part does**

- Splitting on ` ``` ` puts the text outside code blocks at positions 0, 2, 4 and the code at 1, 3, 5.
- If the last block isn't closed yet, its text is still at an odd position. So half-finished code looks right while it streams.
- `replace(/^\w*\n/, "")` removes the language name, such as `ts`, from the first line.
- No HTML is made at any point. The result is a plain list.

It understands code blocks and `inline code`, and shows everything else as it was written. That is a deliberate limit: lists and links stay as text, so an answer can't contain a link that tricks someone.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| Early messages are ignored in a long chat | Expected. They were trimmed. Summarising them is a later improvement |
| "Text content does not match" warnings | You read `localStorage` while the server was drawing the page. The build shows the fix |
| The build says that `dynamic` is not compatible with `cacheComponents` | Remove `export const dynamic = ...`, as explained in the build |

## Exercise

**The problem.** Let visitors choose between two models, without letting them choose anything else.

Do this **after** the project build, when your tests are running.

**Your task**

1. Write the test first: a model on the list is accepted, an unknown one is refused, and leaving it out gives the first model.
2. Run it and watch it fail.
3. Add an allowed list on the server, and make the test pass.
4. Pass the chosen model on to Ollama.

**Expected result.** A request for `huge-model:900b` gets a 400 and never reaches Ollama.

**A way to start.** The browser sends a *wish*. The server decides. Where does your code already make decisions about requests?

:::hint{title="Hint 1: the check"}
`ChatRequest` can have one more field. `z.enum(MODELS).default(MODELS[0])` refuses unknown names and fills in a missing one.
:::

:::hint{title="Hint 2: why not check it in the browser?"}
You can offer only two choices in the menu, and you should. But anyone can send a request without your menu.
:::

:::solution{title="Show the solution"}
```ts title="tests/model.test.ts" src="code/model.test.ts"
```

```ts title="src/lib/models.ts" src="code/models.ts"
```

Then four small changes:

1. In `chat-schema.ts`, add `model: z.enum(MODELS).default(MODELS[0]),` above `messages`.
2. In `llm.ts`, delete the `MODEL` constant. Give `chatStream` and `chat` a third argument, `model: Model = MODELS[0]`, and pass it to `post`, which puts it in the request.
3. In the route, call `chatStream(messages, stop.signal, checked.data.model)`.
4. In `Chat.tsx`, add a `<select>` and send its value with the messages.

`OLLAMA_MODEL` in `.env.local` no longer does anything, because the list has replaced it. Say so in your README. Both models must be downloaded with `ollama pull`.
:::

**Want more?** Add a Copy button to code blocks, or use the `Retry-After` header to show a countdown.

## Revision

**Remember these five things**

1. Cheap checks first, the model last.
2. Before the first piece, send a status. After it, send an event.
3. Stop is a chain from the browser to the model.
4. A model's answer is untrusted text. Draw it as data.
5. Say clearly what you tested and what you didn't.

**Key words**

| Word | Meaning |
| --- | --- |
| Trimming | Sending only the newest part of a chat |
| Server-sent events | A standard text format for a stream of events |
| Cross-site scripting | Making someone else's page run your code |
| Allow-list | A list of permitted values. Everything else is refused |
| Smoke test | A quick check that the whole running app works |
| README | The first page a visitor to your project reads |

**Before Week 2, make sure you can**

- explain the whole trip in two minutes, without notes
- name the two phases of an error, and why they differ
- show your five tests and say what each one protects

**Do this now:** do the **Project build** below. When it is finished, tell a friend how your chat works, and note where you got stuck. Next week you teach the model about your own documents.
