---
minutes: 160
goal: Three designs drawn without notes, each explained in two minutes, plus one that you've never seen.
---

## Prepare the board

You need paper, a pen, a timer and your phone as a recorder. Save the ten questions in your kit:

```text title="questions/design.txt" src="code/design.txt"
```

Write the eight steps from memory at the edge of a sheet: **questions, numbers, drawing, data, model, tests, cost and load, risks and launch.**

The rules for each design today:

1. Ten minutes: speak and draw, **without** notes.
2. Compare with our points, and mark in red what was missing.
3. Two minutes: explain the whole design to your phone.
4. Listen to it. Then do it once more.

**Check:** can you write down the eight words without looking? If not, copy them out twice.

## Design 1: PDFs for many customers

> "Design a product where each customer uploads PDFs and chats with them."

You've built this one for yourself. Now it's for a thousand companies. Set the timer to ten minutes.

:::hint{title="Stuck? One question for each step"}
Who owns a file? How many questions a day? Where does a file go after the upload? What's stored with each chunk? What does the model do, and what doesn't it do? How do you prove that the customers are separated? What does it cost? What's the worst thing that can happen?
:::

:::solution{title="Compare"}
- **Questions:** how large are the files, are they scanned, may customers share something, are page numbers needed?
- **Numbers:** 5,000 questions a day, 4,000 tokens in, 500 out.
- **Drawing:** upload, check size and content, read the text for each page, chunks with page numbers, embeddings, store. For questions: filter by **owner**, search, limit, answer, check the sources.
- **Data:** each chunk has its owner. Deleting a file also deletes its chunks and embeddings.
- **Model:** a larger one for quality. Page numbers come from the database, never from the model.
- **Tests:** questions with known pages, questions without an answer. And a test with **two customers**: each asks about the other one's file.
- **Cost:** $0.013 for each question, $65 a day. Two million chunks with 1,536 numbers each need about 11.4 GB for the numbers alone.
- **Risks:** a leak between customers is the worst. Then hidden orders in a PDF, scans, and very large files.

In two minutes: "The main rule is that each search carries the customer's id, taken from the session. I'd test that before everything else."
:::

**Check:** did the word "owner" or "customer id" appear in your drawing **inside** the search? If it was only in the text, draw it again.

Now the two minutes with the recorder. Then a second time.

## Design 2: a million comments a day

> "Design a system that checks a million comments a day for abuse."

This one is about crowds and fairness. Ten minutes.

:::hint{title="Stuck? Think about the errors"}
There are two kinds: a bad comment gets through, or a good one is blocked. Which one is worse here? Ask it aloud.
:::

:::solution{title="Compare"}
- **Questions:** what counts as abuse, and who decides that? Which mistake is worse? Which languages? Can people object? Are there laws for this?
- **Numbers:** a million a day, 400 tokens in, 30 out, six times as many at the busiest moment.
- **Drawing:** simple rules first, they're almost free. Then a small model with a label and a confidence. Three ways out: publish, block, or a person. And a way to object.
- **Data:** the decisions of people become new test examples. Keep texts only briefly.
- **Model:** the smallest that's good enough. The comment is foreign text and will try to talk to it.
- **Tests:** both kinds of errors, separately **for each language and group**. An average hides unfairness.
- **Cost:** about $55 a day. But 69 calls at once, and 1.8 million tokens a minute. You need a queue, and a plan for the hour when the model doesn't answer.
- **Risks:** clever users, unfair blocking, and people who have to read terrible things all day.

In two minutes: "Rules, then a small model, then people for the doubtful cases and objections. The bill is small and the crowd is large. I'd measure for each language."
:::

**Check:** did you say what happens to new comments when the model is down? There are two answers, wait or publish and check later. Choose one, and give a reason.

Two minutes with the recorder, twice.

## Design 3: the research agent

> "Design an agent that researches a question on the web and writes a report."

Here you need Day 25 again: loops, limits and foreign text. Ten minutes.

:::hint{title="Stuck? The three capabilities"}
Foreign text is certain here. Which of the other two do you take away?
:::

:::solution{title="Compare"}
- **Questions:** how long may it take, what may one report cost, does it only read, which sources are good?
- **Numbers:** 500 reports a day, eight calls each, 8,000 tokens in and 800 out for each call.
- **Drawing:** a plan with a few questions. A loop: search, read, write a note **with a quote and the address**. Then the report from the notes. Then code checks whether each quote exists. Then a person reads it.
- **Data:** the notes and the log, so that you can replay a run.
- **Model:** a larger one. It only gets **reading** tools.
- **Tests:** questions with known good sources, share of right sources, steps and cost. Read whole runs and not only the reports.
- **Cost:** about $0.19 for each report, $96 a day. That's a lot for one task, so there's a limit for steps, tokens and time.
- **Risks:** orders in web pages, invented sources, weak sources, endless loops.

In two minutes: "Only reading tools, so that nothing can be sent out. A fixed budget. A quote for each claim, checked by code. A person reads the report before it goes anywhere."
:::

**Check:** is there a number in your drawing at which the loop stops?

Two minutes with the recorder, twice.

## One that you haven't prepared

Now let chance decide:

```powershell title="PowerShell"
node practice.mjs design 1
```

If one of today's three comes up, or the shop from the lesson, start again. Speak for fifteen minutes and answer the follow-up question. This time, the kit asks for the eight parts, so type for example `1234578` if the tests were missing.

After that, compare with the table of ten designs in the lesson. Did you name the main risk?

Then answer these three questions aloud. They come up again and again:

1. "It costs too much. What do you do?"
2. "Why isn't that an agent?" Or: "Why is it one?"
3. "What would you measure first?"

:::solution{title="Compare"}
1. Measure where the tokens go. Then a smaller model, shorter input, fewer calls, batch for what can wait. Each only if the test questions stay just as good.
2. Known steps are a workflow: cheaper and easier to test. An agent only where the next step really depends on what was just found.
3. Whatever could make the whole plan pointless. For example: how many of 100 real questions can be answered from our documents at all?
:::

**Check:** which of the eight steps did you forget most often today?

## Your one-page sheet

Take a clean sheet for each of your three designs. One drawing, three numbers and one sentence about the main risk. That's enough. If you need more text, you haven't practised enough yet.

At the bottom, write the step that you tend to forget. Read it tomorrow before the mock interview.

**You've finished Day 27.** You can now start with an empty board and a single sentence. That's what today was about.

:::note{title="How this was tested"}
The numbers come from the estimator of the lesson and rest on assumptions. The size of 11.4 GB is 2,000,000 × 1,536 × 4 bytes. None of these systems was built, and the comparison lists are one good answer among several.
:::
