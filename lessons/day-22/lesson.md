---
day: 22
title: Polish projects
minutes: 85
objectives:
  - Write a README that a stranger can follow, with an honest list of limits
  - Search the whole history of a repository for keys, and react correctly if you find one
  - Prove with a fresh copy that your project starts on another computer
  - Record a short demo that also shows a safe failure
summary: Three finished projects are worth little if nobody can start them. Today you look at your work with the eyes of a stranger who has one minute.
sources:
  - { chapter: 42, pages: 1036-1049 }
checked: 2026-12-26
---

## Introduction

You've built a chat, an assistant for PDFs and a third project. Today you add nothing new to them. You make sure that somebody else can **understand, start and trust** them.

You check the READMEs, search the whole past of your repositories for keys, start each project from a fresh copy, and record a short demo.

**Why learn this?** The people who invite you to an interview haven't seen you work. They see a page on GitHub, perhaps for a minute. And a key that you deleted months ago is still there for everyone who knows where to look.

## Simple explanation

### The flat you want to rent out

You know your flat. You know that the light switch is behind the door and that the key sticks a little. A visitor knows none of that.

So before the visit you'd do four things:

- put a **note** by the door that explains everything (the README)
- check that there are **no private letters** in the drawers (the history scan)
- let a **friend** try to get in with your instructions (the fresh copy)
- show the best room first, and be honest about the **damp corner** (the demo and the limits)

:::concept{id="stranger-test" title="It works only when it works for a stranger"}
"It runs on my computer" proves that your computer is set up. A fresh copy proves that the project is complete.
:::

### Why you'd show the damp corner

It feels wrong to write down what doesn't work. But a visitor who finds the damp corner alone wonders what else you're hiding. If you show it, they believe the rest.

A **Limits** section works the same way. "Tested with 30 questions that I wrote myself" tells a developer more than "highly accurate".

### In React terms

A README is like the props of a component that somebody else will use. If a required prop isn't documented, the component is broken for them, even if the code is perfect.

## How it works

### What people want to know

The book lists four questions that a team has in its head. This is the author's judgement and not a survey:

| Question | What answers it |
| --- | --- |
| Can this person finish something? | A project that starts in five minutes |
| Do they know where models fail? | A Limits section, and tests for failures |
| Do they work safely with AI tools? | Reviewed changes, tests, no keys |
| Can they explain their choices? | A short "why" for each big decision |

### Git never forgets

You learned to keep keys in `.env.local`. But what if a key was in a commit for just one day?

```flow label="A deleted key is still there"
Commit 2 | You add a file with a key by mistake
Commit 3 | You notice it and delete the file
Today | The file is gone from the folder
The history | Commit 2 still contains it, for everyone with a copy
```

A Git repository is a stack of photos. Taking a letter off the table doesn't change yesterday's photo.

:::concept{id="revoke-first" title="A leaked key is changed, not deleted"}
Go to the provider first, cancel the key and create a new one. Then clean up. Somebody may already have copied it, and no command can take back a copy.
:::

GitHub's documentation says the same: cancel the key first, and after that rewriting the history is usually unnecessary. Rewriting is for things that **can't** be cancelled, such as personal data. Even then, copies can stay in forks and other people's folders.

GitHub also helps you. For your own account, **push protection** is on by default: it refuses a push to a public repository if it recognises a key in it. It recognises only supported kinds of keys, so it's a net and not a guarantee.

### The demo: three minutes, with a failure

| Time | What you show |
| --- | --- |
| 0:00 to 0:20 | The problem in one sentence, and who has it |
| 0:20 to 1:20 | It works: one good question, live |
| 1:20 to 2:00 | It fails **safely**: a question it can't answer |
| 2:00 to 2:30 | What went wrong while you built it |
| 2:30 to 3:00 | What comes next, and what you haven't tested |

The third line is the one that people remember. Almost everybody shows only success.

:::concept{id="safe-failure" title="Show a failure on purpose"}
"I could not find this in your documents" is not embarrassing. It shows that you thought about the day when things go wrong.
:::

For the README, record a shorter version of 60 to 90 seconds. It's also your backup if the network fails in an interview. Then you say calmly: "This is a recording from this morning."

### Say what the AI wrote

You're applying for work **with** AI tools, so using them is fine. Hiding it isn't. One sentence is enough: "I used an AI tool for the first draft of the tests, then reviewed and changed them."

The price of that sentence: you must be able to explain every file. If you can't, read it until you can, or take it out.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The missing step.** A README says "run `npm run dev`". A reviewer does it and sees a red error, because a settings file is missing that only the author has. The reviewer closes the tab.

**The old key.** Someone makes a private repository public to show it in an application. The code is clean. A key from the first week is still in the history, and automatic programs search new public repositories for exactly that.

**The honest line.** Two similar projects: one says "production-ready", the other "tried with 40 pages, never with real customers". In the interview, the second person gets interesting questions. The first one has to defend a sentence.

## Build it

You need a folder for small helpers. You'll use it until Day 30:

```powershell title="PowerShell"
mkdir interview-kit
cd interview-kit
```

All files in it end with `.mjs`. They run directly with Node.js and need no installation.

### 1. Check the READMEs

```js title="check-readme.mjs" src="code/check-readme.mjs"
```

**What each part does**

- `SECTIONS` holds the five headings that you know from Day 7.
- Code blocks are taken out before it looks for headings. In PowerShell, `# text` is a comment and not a heading.
- It compares each `npm run ...` in the README with `package.json`. A renamed script is a typical reason why instructions stop working.
- It knows the form, but not the truth. "Limits: none" would pass.

Run it for each of your projects, with your own path:

```powershell title="PowerShell"
node check-readme.mjs C:\path\to\pdf-chat
```

```text title="Output for a project without its own README"
- Section is missing: what it does
- Section is missing: how to run
- Section is missing: how it works
- Section is missing: tests
- Section is missing: limits
- This still contains the text of the Next.js template.
6 things to repair.
```

Repair one project after the other. Take the README of your chat as a pattern, but write every sentence new.

### 2. Practise on a repository with a past

First, a harmless target. This script builds a repository with five commits, and something was wrong in two of them:

```js title="leaky-repo.mjs" src="code/leaky-repo.mjs"
```

```powershell title="PowerShell"
node leaky-repo.mjs
```

It prints the path of a new folder. Look into it: two small files, and everything is clean. Is it?

### 3. Search the whole history

```js title="scan-history.mjs" src="code/scan-history.mjs"
```

**What each part does**

- `git log --all -p` prints every change on every branch, from the first commit on. The script reads it line by line, so large repositories are fine.
- Only lines with `+` matter: something was added there.
- Settings files are reported by name. Whatever is in them, they don't belong in public.
- It shows only the first six characters. A scanner that prints whole keys puts them into your terminal, and perhaps into a screenshot.

```powershell title="PowerShell"
node scan-history.mjs C:\path\that\was\printed
```

```text title="Output (your commit numbers are different)"
password or secret in db.js: passwo... (25 characters)
    commit 5469651
settings file in .env.local: should this be public?
    commit 985a3ae
AI provider key in .env.local: sk-dem... (39 characters)
    commit 985a3ae
5 commits read, 3 places to look at.
```

The folder looked clean. The history isn't.

Now scan your real projects. **Not every hit is a leak.** When we ran it on the repository of this website, it found one place:

```text title="Our own false alarm"
password or secret in lessons/day-13/code/AuthForm.tsx: passwo... (26 characters)
```

It's the login form from Day 13. The line contains `"current-password" : "new-password"`. These words tell the browser which password it may suggest, and nothing is secret about them. Look at each hit yourself.

### 4. Start it from a fresh copy

This is the most honest test of all. A clone contains only what Git knows:

```powershell title="PowerShell"
git clone C:\path\to\pdf-chat fresh-copy
cd fresh-copy
```

Now follow **your own README**, word by word. Don't use anything that you only know from memory. Write down each place where you had to think, and repair the README there.

The usual finds: `.env.example` isn't in Git, a sample file is missing, or a step was never written down. Delete `fresh-copy` afterwards.

### 5. Record the demo

Use a recorder that you have, for example the Snipping Tool in Windows 11. Before you start:

- close other tabs, mail and notifications
- use only invented documents and test accounts
- write down your two questions: one that works, one that must fail safely

Record 60 to 90 seconds, and watch the video once with only one question: is something private visible? Then put it at the top of the README, as a video, a GIF or a link.

:::note{title="How this was tested"}
All three scripts were run. The outputs above are real, from the practice repository and from the repository of this website. The scanner doesn't read merge commits and knows only a few kinds of keys, so "0 places" is a good sign and not a proof. The recording was not tried for this page.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `not a git repository` | The path is wrong, or the project was never saved with Git |
| The scanner finds a real key | Cancel it at the provider **now**. Everything else can wait |
| GitHub refuses your push | Read the message. It names the file and the commit with the key |
| The fresh copy doesn't start | Good that you found it. Add the missing step or file |

## Exercise

**The problem.** A friend asks you to check this README before they apply with it:

```md title="README.md"
# Smart Doc AI

A powerful, production-ready AI platform with 99% accuracy.

## How to run
npm run dev

## Tests
Fully tested.
```

You ask, and they tell you: it answers questions about PDF files. It needs Ollama and a settings file. There are 14 tests with a stand-in and no real model. The "99%" is a feeling. They tried it with three PDFs.

**Your task.** Write it again so that every sentence is true, with all five headings, in no more than 25 lines.

**Expected result.** A stranger knows after one minute what it does, how to start it, and what nobody has proved yet.

**A way to start.** Write the Limits first. After that, the other sections almost write themselves.

:::hint{title="Hint 1: the first sentence"}
What goes in, what comes out, and for whom? Leave out every word that could stand on any product.
:::

:::hint{title="Hint 2: the 99%"}
There's no measurement, so there's no number. What do they really know?
:::

:::solution{title="Show one solution"}
```md title="README.md"
# Ask your PDFs

Answers questions about your own PDF files, and names the page for each answer.

## What it does
- Shows the page number of each source.
- Says "I could not find this" when the files don't contain the answer.

## How to run
Needs Node.js and Ollama.

    ollama pull qwen3:8b
    copy .env.example .env.local
    npm install
    npm run dev

## How it works
Browser -> Next.js server -> search in the PDFs -> Ollama -> checked answer

## Tests
`npm test` runs 14 tests. They use a stand-in for the model.

## Limits
- Tried with three PDFs. Scanned pages don't work.
- The quality of real model answers has not been measured.
```

It's less impressive in the first line and much more convincing in the last one. "Scanned pages don't work" is our guess for this example. In a real README, you'd try it first.
:::

**Want more?** Give your README to somebody who can't program. Can they tell you what the project does?

## Revision

**Remember these five things**

1. A project is finished when a stranger can start it.
2. Limits make the rest believable.
3. Git keeps deleted files. Search the history, not only the folder.
4. A leaked key is cancelled first and cleaned up later.
5. A good demo shows one safe failure.

**Key words**

| Word | Meaning |
| --- | --- |
| History scan | A search for keys in all old commits |
| Revoke | To cancel a key, so that it no longer works |
| Rotate | To replace a key with a new one |
| Push protection | GitHub refuses a push that contains a known kind of key |
| Fresh clone | A new copy that contains only what Git knows |

**Before Day 23, make sure you can**

- name the five headings of a README
- say what you do in the first minute after a leak
- start your best project from a fresh copy

**Do this now:** send the link to your best project to a friend. Ask only one question: "What does it do?"
