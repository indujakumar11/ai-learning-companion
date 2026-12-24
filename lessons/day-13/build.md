---
minutes: 165
goal: A working app with accounts, PDF uploads, cited answers and page numbers, checked by a script that plays two people.
---

## Get everything ready

You need these from earlier this week in `src/lib`: `vector.ts`, `embed.ts`, `llm-error.ts`, `chunk.ts`, `llm.ts`, `prompt.ts`, `citations.ts`, `answer.ts`, `citation-parts.ts`, `keyword.ts`, `fuse.ts`, and the **Day 12** versions of `db.ts`, `store.ts`, `documents.ts` and `hybrid.ts`. From this morning you need `pdf.ts` and `password.ts`.

Copy `src/lib/rate-limit.ts` from your `ai-chat` project. It doesn't change.

Some packages load extra files while they run, so tell Next.js to leave them alone. Keep the settings that are already in the file and add the last one:

```ts title="next.config.ts" src="code/next.config.ts"
```

Make the folders:

```powershell title="PowerShell"
mkdir src/components, src/app/api/auth, src/app/api/docs, src/app/api/ask
```

**Check:** `npm test` still passes, and `.gitignore` contains `/data/db` and `/data/app-db`.

## Open one database for the app

```ts title="src/lib/app-db.ts" src="code/app-db.ts"
```

- The table for chunks comes from Day 12. This file adds users and sessions.
- `REFERENCES users (id)` means that a session can't exist without its user.
- `??=` opens the database on the first request, and every later request uses the same one.

:::correction{title="Different from the book"}
The book keeps users and documents in JSON files. You already have a database, so we use that.
:::

PGlite lets only one program open the folder. So don't run two copies of the app at once.

## Know who is asking

```ts title="src/lib/auth.ts" src="code/auth.ts"
```

- `currentUser` is the only place that decides who you are. It returns `null` when anything is missing, unknown or too old.
- `fromOurSite` compares the `Origin` header with your own address. It's a second wall next to `sameSite`.
- Every query uses `$1`, as you learned on Day 10.

Now the route that logs people in and out:

```ts title="src/app/api/auth/route.ts" src="code/auth-route.ts"
```

- `ON CONFLICT (email) DO NOTHING` lets the database decide if the address is free. Two quick clicks can't make two accounts.
- For an unknown address, it still checks a password against the hash of `nobody`. Without this, the answer would come back faster, and the time would tell which addresses exist.
- The limiter counts per email address, so nobody can try thousands of passwords on one account.

**Check:** `npx tsc --noEmit` shows no errors.

## Upload, list and delete

```ts title="src/app/api/docs/route.ts" src="code/docs-route.ts"
```

- `user.id` goes into every call. It never comes from the form.
- `file.name.replace(...)` keeps only safe characters in the name.
- A second upload with the same name **replaces** the first. That is Day 10's `saveDocument`, and unchanged chunks aren't embedded again.
- There are two kinds of error. An `UploadError` is shown. Everything else is logged, and the visitor gets a safe sentence.

## Ask a question

```ts title="src/app/api/ask/route.ts" src="code/ask-route.ts"
```

This route is short, because the week's work is in `answerQuestion` and `hybridSearch`. Read the order: our site, login, valid question, rate limit, and only then the expensive part.

:::correction{title="Different from the book"}
The book streams the answer. We wait for all of it, so that invented sources are removed **before** anyone sees them. The price is a longer wait. "Want more?" at the end shows the way back to streaming.
:::

**Check:** `npx tsc --noEmit` again.

## Build the screen

A small helper first. Every failure becomes a message that you can show:

```ts title="src/lib/send.ts" src="code/send.ts"
```

The login form:

```tsx title="src/components/AuthForm.tsx" src="code/AuthForm.tsx"
```

`autoComplete` lets password managers do their work. `router.refresh()` asks the server for the page again, now with the cookie.

The answer, with buttons for the sources:

```tsx title="src/components/CitedAnswer.tsx" src="code/CitedAnswer.tsx"
```

`part.text` is always plain text for React, so an answer can't put HTML into your page.

The main screen:

```tsx title="src/components/Workspace.tsx" src="code/Workspace.tsx"
```

- `run` handles waiting and errors for every action, so no button can forget them.
- `aria-live="polite"` makes a screen reader announce new answers.
- `finish` fills in the last item, whether the answer worked or not. The question always stays on the screen.

The page decides which screen to send:

```tsx title="src/app/page.tsx" src="code/page.tsx"
```

:::correction{title="Updated since the book"}
The book uses `export const dynamic = "force-dynamic"`. As on Day 7, that line stops the build in new Next.js projects. A part that reads cookies goes inside `<Suspense>` instead.
:::

And the styles. Replace the whole file:

```css title="src/app/globals.css" src="code/globals.css"
```

If the project contains `src/app/page.module.css`, you can delete it.

## Try it as a visitor

Start the stand-in with `npm run fake` in one terminal and `npm run dev` in another. Then open `http://localhost:3000`:

1. Make an account. Any address works, such as `asha@example.com`.
2. Upload `data/acme-handbook.pdf`. You should see "4 pages".
3. Ask "How long do reset links last?" and press the number behind the answer. It should show page 2.
4. Ask "What is the capital of France?" The app should refuse.
5. Ask "CRASH how long do reset links last?" The error should be polite and tell you nothing about the server.
6. Make the window as narrow as a phone. Nothing should move sideways.
7. Log out, make a second account, and check that it has no documents.

If an answer comes from the wrong passage, that's interesting and not a disaster. Write the question down for tomorrow.

## Check the whole app

This script does the same as you, but as two people and in a few seconds:

```js title="scripts/smoke.mjs" src="code/smoke.mjs"
```

Stop `npm run dev` first. Then use the finished build:

```powershell title="PowerShell"
npm run build
npm start
```

In another terminal, with the stand-in still running:

```powershell title="PowerShell"
npm run smoke
```

You should see 12 lines with `PASS`, and `All smoke checks passed.` The most important ones are about Ben, who tries to find, ask about and delete Asha's document.

The script leaves test accounts behind. To start clean, stop the app and delete the folder `data/app-db`.

## Look for leaks

The browser must never receive server details. Search the files that it downloads:

```powershell title="PowerShell"
Get-ChildItem .next/static -Recurse -File | Select-String -Pattern "11434","4010","OLLAMA_HOST","password_hash" -List
```

No output is good. Then open the Network tab, ask a question and look at the answer. It contains the passages of **your** document, and nothing about other people.

## Finish the project

Write a README with the five headings from Day 7: **What it does, How to run, How it works, Tests, Limits**. Under **Limits**, be honest. For example:

- The login has no password reset and doesn't check email addresses.
- Scanned PDFs are refused.
- The database allows one running copy of the app.
- Answers were tested with a stand-in, so their quality is unknown.

Before you save with Git, run `git status` and check that `data/app-db` and `.env.local` are **not** in the list.

If you have Ollama, delete the two lines in `.env.local`, start the app again, and upload the PDF again. A new model needs new vectors, and until then the search finds nothing. Ask five questions and write down what you see. Tomorrow you'll do this properly.

**Want more?** Pick one: use yesterday's `rewriteQuestion` for follow-up questions. Or stream the answer as you did on Day 6, and check the citations at the end, before you show them as buttons.

:::note{title="How this was tested"}
The finished app was built and used in a real browser at phone width with the stand-in: account, upload, cited answer, refusal, error, reload and log out. All 12 smoke checks passed, in development mode and with the finished build. It was not run with a real model, on a real phone or in Safari. Safari may refuse the `secure` cookie on `http://localhost`. If you can't stay logged in there, use another browser for local work.
:::
