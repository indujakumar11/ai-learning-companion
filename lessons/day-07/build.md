---
minutes: 170
goal: Turn your streaming chat into a finished project, with saved chats, safe answers, five tests and a README.
---

## Handle long chats and huge requests

Save `src/lib/history.ts` from the lesson, if you haven't yet. Then replace the route with its final version:

```ts title="src/app/api/chat/route.ts" src="code/route.ts"
```

Two things are new since yesterday:

- `MAX_BODY_CHARS` refuses a huge request before it is parsed. The body is read as text first, so its length is known.
- `trimHistory` shortens the chat before the token estimate, so the budget counts what is really sent.

**Check:** the chat still works, and `FLAKY` still gives an answer.

## Draw answers safely

Save `src/lib/answer-parts.ts` from the lesson, then add the component that draws the parts:

```tsx title="src/components/Answer.tsx" src="code/Answer.tsx"
```

Add these styles:

```css title="src/app/globals.css (add at the end)" src="code/extra.css"
```

- `{part.text}` is always text to React. A `<script>` in an answer appears as characters.
- `overflow-x: auto` lets long code scroll inside its own box, so the page never moves sideways on a phone.

You will connect this to the screen in the next step.

## Save the chat in the browser

```ts title="src/lib/saved-chat.ts" src="code/saved-chat.ts"
```

Both functions expect trouble. Storage can be blocked, full, or hold something damaged. The chat must work anyway.

Now the final screen:

```tsx title="src/components/Chat.tsx" src="code/Chat.tsx"
```

What is new since yesterday:

- `useState(loadChat)` reads the saved chat once, when the component starts.
- The effect saves when an answer is **finished**. Saving on every word would be wasteful.
- `New chat` clears the list, and the effect then saves the empty list.
- `<Answer>` draws the model's messages.

There is one more problem. Next.js also draws pages on the server, where `localStorage` doesn't exist. So load the chat only in the browser:

```tsx title="src/app/page.tsx" src="code/page.tsx"
```

**Check:** send `CODE` and look for a code block. Send `HTML` and check that you see `<img ...>` as text. Reload the page, and the chat should still be there.

:::note{title="Saved chats are not private"}
Anyone who uses the same browser can read them. That is fine for a learning project. Say so in your README.
:::

## Add a health check

A health check answers one question: is the app running? It doesn't call the model, so it is quick and free.

```ts title="src/app/api/health/route.ts" src="code/health-route.ts"
```

:::correction{title="Updated since the book"}
The book uses `export const dynamic = "force-dynamic"`. New Next.js projects switch on a setting called `cacheComponents`, and with it that line stops the build. `await connection()` does the same job.
:::

**Check:** `http://localhost:3000/api/health` shows `{"ok":true}`.

## Write five tests

Node has a test runner built in, and `tsx` lets it read TypeScript. Create a `tests` folder with this file:

```ts title="tests/chat.test.ts" src="code/chat.test.ts"
```

Add three commands to the `scripts` part of `package.json`:

```json title="package.json (inside scripts)"
"test": "tsx --test \"tests/*.test.ts\"",
"fake": "node scripts/fake-ollama.mjs",
"smoke": "node scripts/smoke.mjs"
```

```powershell title="PowerShell"
npm test
```

You should see five ticks and `fail 0`.

**Now prove that the tests can fail.** In `read-lines.ts`, change `rest = lines.pop() ?? ""` to `rest = ""`. Run the tests, read the failure, and put it back. A test that has never failed might not be testing anything.

## Check the whole app

Unit tests check the parts. A **smoke test** checks that the running app works as a whole.

```js title="scripts/smoke.mjs" src="code/smoke.mjs"
```

Use the finished build this time, not development mode. Stop `npm run dev` first:

```powershell title="PowerShell"
npm run build
npm start
```

In another terminal, with the stand-in server still running:

```powershell title="PowerShell"
npm run smoke
```

```text
PASS an answer arrives in several pieces and ends with done
PASS a system message from the browser is refused
PASS a missing model gives 500 and no details
PASS a service that recovers is retried
PASS a failure halfway becomes an error event
PASS the sixth quick message is refused (200,200,200,200,200,429)
All smoke checks passed.
```

:::note{title="Strange results? Check for an old server"}
If a check fails and makes no sense, an old copy of the app may still be running on port 3000. Close every terminal and start again. The author of the book lost time to this too.
:::

## Look for leaks

The browser must never receive Ollama's address. Search the files that the browser downloads:

```powershell title="PowerShell"
Get-ChildItem .next/static -Recurse -File | Select-String -Pattern "11434","4010","OLLAMA_HOST" -List
```

No output means that nothing was found. If you use a paid provider one day, search for part of your key in the same way.

Then open the Network tab in your browser, send a message, and check that the only requests go to your own app.

## Write the README

A stranger should understand your project in one minute and run it in five. The book uses these five headings: **What it does, How to run, How it works, Tests, Limits**.

Here is an example. Replace `README.md`, but change it until every sentence is true for **your** project:

```md title="README.md" src="code/README-template.md"
```

The README mentions `.env.example`, so create it:

```text title=".env.example"
# Copy this file to .env.local. Ollama needs no key.
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
DAILY_TOKENS=100000
```

New Next.js projects ignore every file that starts with `.env`, including this one. Add one line to `.gitignore`, below `.env*`:

```text title=".gitignore"
!.env.example
```

The **Limits** section is the one that people skip. It shows that you know what you haven't proved, and that is what a careful engineer does.

## Try a real model

Everything so far used a stand-in, so nobody has checked a real answer yet. If Ollama is installed, change `OLLAMA_HOST` in `.env.local` to `http://localhost:11434`, restart, and write down what you see:

1. Ask a fact, a code question and a vague question. Are the answers useful?
2. Ask for something long and press Stop. Does your computer calm down? On Windows, watch Task Manager.
3. Close the app and ask the first question again. How long is the wait for the first word?

Put what you learned under **Limits**, with the model's name. "Tried 3 questions with qwen3:8b on a laptop" is honest and useful.

**You're done.** You have a real project: it streams, stops, protects itself, has tests, and explains itself. Save it with Git, and check first that `git status` doesn't list `.env.local`.

:::note{title="How this was tested"}
The finished app was built and tested in a real browser with the stand-in server. The five tests and the smoke test passed. This last step, with a real model, was not run while writing the lesson. It's yours to do.
:::
