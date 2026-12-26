---
minutes: 180
goal: One complete mock interview with 15 questions and one design, and a list of every stumble.
---

## Set up the room

- Your friend sits at the computer with `interview-kit` open.
- You sit opposite and can't see the screen.
- On your side: water, paper, a pen. Nothing else.
- The phone records. Ask your friend whether that's fine for them.

Your friend begins: **"Hello, nice to meet you. Tell me about yourself."**

Answer in 30 seconds to two minutes. Then your friend starts the questions.

**Check:** is the recorder running, and is your own screen out of sight?

## Fifteen questions

Your friend runs:

```powershell title="PowerShell"
node practice.mjs all 15
```

For each question, your friend does this:

1. Reads the question aloud.
2. Presses Enter when you've finished. That stops the clock.
3. Reads the follow-up question, and presses Enter after your answer.
4. Types the parts that they really heard, for example `124`. For a story, the four parts are situation, task, action and result.
5. Types a stumble in a few words, or only Enter.

You help with point 5. Say aloud, right after your answer: "That was a gap", "The words were missing", "No example" or "Nerves". Your friend types this word first, such as `gap: what is MRR`.

Don't discuss the answer now. On to the next one.

**Check:** at the end, the kit says how many of the 15 answers had a stumble. There's no good or bad number. If it's 0, ask your friend whether they were being polite.

## One design

Take a break of five minutes. Then:

```powershell title="PowerShell"
node practice.mjs design 1
```

You have about 20 minutes, paper and a pen. Begin with your questions. Your friend may invent the answers: "How many users? Let's say 5,000."

Your friend should ask at least once in the middle:

- "And what if the answer is wrong?"
- "What does that cost?"

At the end, they type the parts that they heard, from 1 to 8.

**Check:** hold up your drawing. Can your friend explain in two sentences what the system does? If not, that's a stumble too, and it belongs in the list.

## Ask, and get feedback

Now it's your turn to ask. Use your three questions from the lesson. Your friend answers however they like. It's about how it feels to ask.

Then stop the recorder and talk about it. The order is important:

1. **You first:** what went well? Where did you feel unsure?
2. **Your friend:** what did they understand best?
3. **Your friend:** where did they lose the thread?
4. **Your friend:** one tip. Only one.

Write the answers down in `feedback.md`. Don't defend yourself. "That was hard to understand" can't be wrong, because it's what happened to them.

**Check:** does `feedback.md` contain at least one sentence that surprised you?

## Swap roles

Is your friend learning too? Then rename the log first, so that the two of you don't mix up your results:

```powershell title="PowerShell"
Rename-Item log.json log-me.json
```

Now you ask. Watch for one thing: at what moment do **you** know that the other person has understood it? It's nearly always the example.

Afterwards, rename your friend's file and send it to them. Then give your own the name `log.json` again:

```powershell title="PowerShell"
Rename-Item log.json log-friend.json
Rename-Item log-me.json log.json
```

**Check:** open `log.json`. Are your own notes in it?

## If you're alone

It's less good, but far better than nothing.

1. Sit in front of your phone's camera and not in front of the kit.
2. Start `node practice.mjs all 15`. Read the question aloud, look into the camera and answer.
3. Be strict with the parts: only type what you **said**, not what you meant.
4. For the design, speak to the camera and hold up your drawing at the end.
5. Watch the video tomorrow, not today. With one night in between, you'll hear it like a stranger.

Ask somebody this week for only 15 minutes and five questions. They don't have to know anything about AI.

**Check:** is there a date and a name for these 15 minutes?

## Look at the list

Open `log.json` once and only read your notes. Don't repair anything today. Count:

- How many gaps, words, examples, nerves?
- Which part did you leave out most often?

Tomorrow, a small script turns this list into a plan.

**You've finished Day 28.** The hardest part of the month is behind you. Close the computer, and do something completely different this evening.

:::note{title="How this was tested"}
All commands were run, and the kit saved 15 answers and one design. No real mock interview took place for this page, so the times are estimates.
:::
