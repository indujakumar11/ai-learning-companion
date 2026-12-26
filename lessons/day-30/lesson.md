---
day: 30
title: Apply
minutes: 85
objectives:
  - Write a one-page résumé in which every number is true
  - Prepare your GitHub page and your LinkedIn profile for visitors
  - Adapt an application to a job advertisement without lying
  - Send your first five applications and keep a list of them
summary: Thirty days ago, you made your first call to a model. Today you write down what you can do, and you show it to somebody who's looking for exactly that.
sources:
  - { chapter: 43, pages: 1050-1066 }
  - { chapter: 42, pages: 1036-1049 }
checked: 2026-12-26
---

## Introduction

This is the last day of the plan. You put your work into words, tidy up your public pages and send your first applications.

**Why learn this?** You can do much more than a month ago, but nobody knows that yet. An application is a kind of interface: it shows other people what's inside.

One thing first: if your projects aren't ready, don't apply today. Apply when you can start a demo, explain it and answer the questions. A week later is completely fine.

## Simple explanation

### The shop window

A shop window doesn't show everything in the shop. It shows three good things, well lit. Whoever walks past has a few seconds. If one thing fits, they come in.

- Your **résumé** is the window.
- Your **projects** are the things in it.
- The **interview** is the conversation inside.

And one rule holds for every window: you must really have in stock what's in it.

:::concept{id="can-defend" title="Write only what you can defend"}
They may ask about every word on the page. If you'd be afraid of a question about it, take the word out.
:::

### Your story in one sentence

> Front-end developer (React, TypeScript) with two years in production, now building AI functions with search, sources and tests.

Change it until it's true for you. Then use it everywhere: at the top of the résumé, on LinkedIn, on GitHub and as the beginning of your 30-second answer.

"Now building" is honest if you've built something. "AI expert" isn't, after 30 days.

### In React terms

One source, several places. If you say something different about yourself in three places, that's state that has got out of step. Your sentence is the single source of truth.

## How it works

### One page, six parts

| Part | What's in it |
| --- | --- |
| Head | Name, city, email, GitHub, LinkedIn |
| One sentence | Your story |
| Skills | In three honest groups |
| Projects | Two or three, the best first |
| Work | What you did, in plain words |
| Education | Short |

In the book, projects come before work, because they show what this job is about. If your work already fits, turn it around. In some countries, other rules are usual, for example for photos.

### Skills in three groups

- **Every day:** what you use at work without thinking
- **Built with:** what you've written real code with, such as Ollama, embeddings, zod
- **Learning:** what you know from reading

These groups protect you. Nobody asks for deep knowledge of something under "Learning", and under "Every day" you're safe.

### A line that works

```flow label="Four parts of a strong line"
Verb | Built, measured, repaired, tested
What | The thing that you made or changed
Number | Something that you counted yourself
How checked | Tests, questions, a comparison
```

| Weak | Better (invented example) |
| --- | --- |
| Responsible for AI features | Built an app that answers questions about PDFs and names the page; checked with 30 questions |
| Used AI tools to code faster | Reviewed every AI-written change line by line; broke the code on purpose to test the tests |

:::concept{id="how-measured" title="Behind each number stands the question \"How did you measure that?\""}
A small number with an answer is strong. A large one without an answer costs you the rest of the conversation.
:::

### Read the advertisement like a spec

Mark three things: what they **need**, what would be **nice**, and which **words** they use. Then change only two things in your résumé: the sentence at the top, and the order of the projects.

If they write "retrieval" and you write "search in documents", take their word, because it's the same thing. If they need something that you can't do, you don't write it. You may still apply when some of it is missing.

:::concept{id="same-truth" title="Another order, the same truth"}
Adapting means putting something else in front. It never means inventing something.
:::

## Real-world examples

These are typical situations, not descriptions of particular companies.

**The long list.** A résumé names 34 technologies. The first question is about number 31. The person saw it once in a video. From now on, the other 33 are doubtful too.

**Hundred times the same.** Somebody sends the same page to a hundred companies and hears nothing. Somebody else sends ten, each with a fitting first sentence. We don't know who gets more answers. But the second person can say in each interview why they applied there.

**The confidential customer.** "Built the payment system for bank X" sounds good. But was that allowed to be public? If you're not sure, leave the name out and describe the work.

## Build it

### 1. Check your lines

Write your résumé lines into `bullets.txt`, one for each line. Save the checker next to it:

```js title="check-bullets.mjs" src="code/check-bullets.mjs"
```

This is our practice file:

```text title="bullets.txt" src="code/bullets.txt"
```

```powershell title="PowerShell"
node check-bullets.mjs
```

```text title="Output"
ok  Built a RAG app over 12 PDF files; measured recall@3 on 30 questions of my own
FIX Responsible for AI features
      weak start: say what YOU did
      no number: what did you count or measure?
FIX Built a chatbot for support questions
      no number: what did you count or measure?
FIX Passionate team player with cutting-edge skills
      no action verb at the start
      no number: what did you count or measure?
      says nothing: "passionate"
      says nothing: "team player"
      says nothing: "cutting-edge"
FIX Cutter of 3 wires
      no action verb at the start
ok  Built a system that cut costs by 90%
```

**What each part does**

- `VERBS`, `WEAK` and `EMPTY` are short lists that we chose. Add your own words. A good line may begin with a verb that isn't there.
- "Cutter" isn't "cut", because the script compares the whole first word.
- Look at the last line. **It's invented, and the checker says ok.** A program can see the form and never the truth. That part is your job.

### 2. Tidy up GitHub

- **Your page:** create a **public** repository with exactly the same name as your user name, and put a `README.md` into it. GitHub shows it on your profile. Three lines are enough: your sentence, your best project, how to reach you.
- **Pinned projects:** GitHub allows six. Take the two or three that you can explain.
- **Old, half-finished things:** make them private or archive them. People may ask about everything that's visible.
- **Licence:** without one, others may look at your code but not simply use it. For a portfolio, decide that on purpose.
- **One last time:** run `scan-history.mjs` from Day 22 before you make anything public.

### 3. Update LinkedIn

Put your sentence at the top, add your best project with its link, and sort your skills like in the résumé. Write the same as in the résumé, because people compare the two.

Your employer can see your profile too. Say nothing there that you wouldn't say to them.

### 4. Choose five jobs

Look for five advertisements where you can do most of what they **need**. Good search words are, for example, "front-end developer AI", "full-stack LLM" or "AI product engineer". Titles differ a lot, so read the tasks and not only the title.

Careful with advertisements that ask for money, copies of your identity card or passwords. A real company needs none of that at this point.

### 5. Send them and keep a list

```md title="applications.md"
| Date | Company | Job | Why me (one sentence) | What I sent | Next step |
| --- | --- | --- | --- | --- | --- |
| 26 Dec | Example Ltd | Front-end + AI | They build search in documents, I've built one | résumé v2, link to pdf-chat | Ask again on 8 Jan |
```

The column "What I sent" matters most. In the interview, you must know which version they have. The list contains private data, so keep it on your computer and out of public repositories.

Before each one: read it aloud once. Is the company's name right? Do the links work in a private browser window?

Then press Send. If you hear nothing after two weeks, a short, friendly question is fine.

:::note{title="How this was tested"}
The checker was run, and the output is real. The rules for GitHub pages and pins come from GitHub's documentation in December 2026. Everything about résumés and applications is advice from the book and not a measurement. Nobody tested it with recruiters.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| The GitHub page doesn't show your text | Is the repository public, is its name exactly your user name, and is the README not empty? |
| "I only have learning projects" | Say so. Tell what you changed in them and measured yourself |
| You keep rewriting the résumé | Set a timer for 30 minutes. Then send it |
| A refusal | That's normal. If you may, ask for one tip. Then the next one |

## Exercise

**The problem.** We invented this advertisement, but it contains typical wishes:

> We're looking for a **front-end developer** (React, TypeScript) for our assistant in internal documents. You need experience with streaming interfaces and an understanding of retrieval. Nice to have: Python, evaluation of LLM answers, Kubernetes.

**Your task.** Write for your **own** application: the sentence at the top, three résumé lines, and three sentences for the mail. Then make two lists: what you can prove, and what you can't do.

**Expected result.** Every point in "need" has a project behind it. For Python and Kubernetes, you've written nothing that isn't true.

**A way to start.** Mark the words of the advertisement, and write the day of this course next to each one.

:::hint{title="Hint 1: need"}
Streaming was Day 6. Retrieval was Days 8 to 14. Which numbers do you have for them?
:::

:::hint{title="Hint 2: nice to have"}
You've done one of the three, on Day 14.
:::

:::solution{title="Show an example (with invented numbers)"}
**At the top:** Front-end developer (React, TypeScript) with two years in production, now building assistants for documents, with streaming and measured search.

**Lines**

- Built a chat for PDF files with page numbers for each answer; checked the search with 30 questions
- Added streaming with a stop button and error states; covered them with 14 checks on the running app
- Measured search quality before and after each change; found 3 causes of wrong answers

**Mail**

"You're building an assistant for internal documents. I've built a small one myself, and the hardest part wasn't the model but finding the right passage. At this link, you can see how I measured that, and what doesn't work yet."

**Can prove:** React, TypeScript, streaming, retrieval, evaluation. **Can't:** Kubernetes. Python: only if you've written some. If they ask: "I haven't used it yet. In the last month, I learned these other things, and this is how I did it."
:::

**Want more?** Give the page to a friend for 20 seconds, then take it away. What do they remember?

## Revision

**Remember these five things**

1. Write only what you can defend.
2. One sentence about you, the same everywhere.
3. Verb, thing, number, how you checked it.
4. Adapt the order and never the truth.
5. Keep a list of what you sent to whom.

**Key words**

| Word | Meaning |
| --- | --- |
| Portfolio | The projects that you show |
| Pinned repository | A project at the top of your GitHub page |
| Profile README | The text on your GitHub page |
| Cover letter | The short text that comes with your résumé |

**Your final list.** Tick only what you could show to somebody.

- I can explain tokens, context window and temperature, and I check the JSON of a model.
- My chat streams, stops and deals with errors.
- I've measured my search with questions of my own.
- My tool loop has a limit, and I've attacked my own app.
- I've found something that an AI tool got wrong.
- Two or three projects have a README with limits, and one has a demo.
- I've done a mock interview, and I can draw three designs.
- Five applications are on their way.

**After Day 30**

- Let **one** project grow: small, regular commits instead of ten new beginnings.
- Explain one design aloud each week, so that it stays with you.
- Read one report a month about an AI function that failed. Would it have happened in your app?
- Check prices, model names and versions before you quote them. The ones in this course are from December 2026.
- Learn the basics of Python if the jobs that you like ask for it.

**Do this now:** send the first application. Then write to your friend: "Done. And you?"

You built three applications in 30 days, broke them on purpose and wrote down honestly what they can't do. That's what this work consists of. Good luck.
