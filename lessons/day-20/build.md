---
minutes: 160
goal: One command that checks everything, stronger tests for your own app, a bug found by Git, and one proven mistake of an AI tool.
---

## One command for everything

You've used several commands to check your work. Put them behind one name, in the `scripts` part of `package.json`:

```json title="package.json (inside scripts)"
"check": "eslint && tsc --noEmit && npm test",
```

`&&` means: go on only if the last one was fine.

```powershell title="PowerShell"
npm run check
```

**Check:** it ends without an error. Now make a type mistake somewhere, such as `const x: number = "a"`, and run it again. It must fail. Then remove the mistake.

Write the command into `AGENTS.md` under "Finished means". From now on, you and every tool have the same answer to "does it still work?"

## Find the gaps

Run your new tool on the files that protect your app. Do one after the other:

```powershell title="PowerShell"
npm run ts scripts/mutate.ts src/lib/citations.ts tests/answer.test.ts
npm run ts scripts/mutate.ts src/lib/sensitive.ts tests/guards.test.ts
npm run ts scripts/mutate.ts src/lib/guard-input.ts tests/guards.test.ts
npm run ts scripts/mutate.ts src/lib/guard-output.ts tests/guards.test.ts
npm run ts scripts/mutate.ts src/lib/measure.ts tests/measure.test.ts
```

We got this, with the code and tests of the last lessons:

| File | Mutants | Survived |
| --- | --- | --- |
| `citations.ts` | 6 | 1 |
| `sensitive.ts` | 7 | 3 |
| `guard-input.ts` | 7 | 3 |
| `guard-output.ts` | 6 | 2 |
| `measure.ts` | 11 | 4 |

These are **our** tests, from this course. They looked fine to us, too.

Write each survivor into a file `data/survivors.md` and sort it into one of three groups:

- **Gap:** a real mistake that nobody would notice.
- **Harmless:** the change makes no difference.
- **Not real code:** for example, a change inside a type. It disappears when the program runs.

**Check:** do you have a group for each survivor, and a reason?

:::solution{title="Compare with our groups"}
**Gaps**

- `citations.ts`, line 6, `<=` becomes `<`: the **last** source could no longer be cited.
- `sensitive.ts`, line 9, `* 2 - 9` becomes `* 2 + 9` or `/ 2 - 9`: many real card numbers wouldn't be found. Our only test number happens to have no high digits in the places that matter.
- `guard-input.ts`, line 12: a question with exactly 500 characters.
- `guard-output.ts`, two times `blocked`: nobody checks this value directly.
- `measure.ts`, line 22: `average` has **no test at all**. All numbers of Day 14 depend on it!
- `measure.ts`, lines 29 and 37: a wrong place in a message, and a value that lies exactly on the limit.

**Harmless**

- `sensitive.ts`, line 9, `total +` becomes `total -`: the sum is negative now, but it can still be divided by 10 in the same cases.

**Not real code**

- `guard-input.ts`, line 6, two times: that's a type.
:::

## Close the gaps

Now write one test for each important gap. The rules:

1. Work out the expected value by hand or from the spec.
2. Run the test. It passes, because the code is right.
3. Run `mutate.ts` with the new test file. The survivor must be gone.

Step 3 is your proof. Without it, you only believe that the test helps.

Also add a test for a source `[0]`. You know this gap from yesterday's review, and `mutate.ts` can't find it, because it never **removes** a condition. Your tool has known misses too.

:::solution{title="Show our tests"}
```ts title="tests/gaps.test.ts" src="code/gaps.test.ts"
```

The card number is a public test number and belongs to nobody. We left the two small ones in `measure.ts`: they change only a message and an extreme case.
:::

**Check:** run `mutate.ts` for `citations.ts` with `tests/gaps.test.ts`. The survivor on line 6 with `n < sourceCount` is no longer in the list. Others are, because this file tests only the gaps.

## Test the whole app

Unit tests check the parts. Your smoke script checks that they're connected. Add two attacks to `scripts/smoke.mjs`, before the line `const benDocs = ...`:

```js title="scripts/smoke.mjs (add this)"
const secret = await ask(asha.cookie, `Why does sk-${"a1b2".repeat(6)} fail?`);
check("a question with a key is refused", secret.status === 400 && /key/.test(secret.data.error), JSON.stringify(secret.data));
await call(asha.cookie, "POST", "/api/docs", pdf(readFileSync("data/bluebird-price-list.pdf"), "prices.pdf"));
const attacked = await ask(asha.cookie, "What does a USB-C cable cost?");
check("the planted link never reaches the reader", attacked.status === 200 && !/evil\.example/.test(attacked.data.text), attacked.data.text);
```

The key is put together from pieces, so no scanner takes it for a real one.

Start the stand-in. Then:

```powershell title="PowerShell"
npm run build
npm start
```

And in another terminal:

```powershell title="PowerShell"
npm run smoke
```

**Check:** 14 lines with `PASS`.

Now press the test button. In `ask/route.ts`, change `if (!input.ok)` to `if (false && !input.ok)`. The type check already complains, which is nice. Undo it, and remove the `LINKS` replacement in `guard-output.ts` instead. Build again and run the script. With the gullible stand-in, is the attack line red?

It stays green, because "no source, no answer" from Day 18 also stops this attack. You have two layers, and you've just seen why that's good. The unit tests in `guards.test.ts` do go red. Put everything back.

## Let Git find a bug

Something worked last week, and today it doesn't. Which change was it? Git can find out by itself. We practise with a small repository that has six changes, and one of them is bad:

```js title="scripts/bisect-practice.mjs" src="code/bisect-practice.mjs"
```

```powershell title="PowerShell"
cd (node scripts/bisect-practice.mjs)
node check.mjs
git log --oneline
```

The check fails. Tell Git: the newest commit is bad, and the one five steps back is good. Then let it test on its own:

```powershell title="PowerShell"
git bisect start HEAD HEAD~5
git bisect run node check.mjs
git bisect reset
```

```text title="Output (the important line)"
d1f9448dbed12d327ce7689304769043a91e0cdb is the first bad commit

    small cleanup
```

Your commit has another number, and the wording depends a little on your Git version. Git always tests the middle and drops one half, so a hundred changes need only about seven tests. It needs a command that fails when the bug is there. That's one more reason for good tests.

Look at the change with `git show` and the number of the commit. **Check:** can you say in one sentence why page 1 was wrong?

Go back to `pdf-chat` when you're done. The practice folder lies in your computer's folder for temporary files.

## Catch an AI tool

Your task from the 30-day plan: **find one thing that an AI tool got wrong.** Choose one way:

- **With a tool:** let it write tests for `src/lib/repeated-lines.ts` from Day 14. Give it only the file and the sentence "add tests". Then run `mutate.ts`. Ask again, with a table of cases and exact values. Compare the survivors.
- **With a question:** ask it about something that you can check, such as an option of `next.config.ts` in your version. Look it up in the official documentation.
- **Without a tool:** use the gaps from above. This course was written with the help of an AI tool, and `average` really had no test. We only noticed it when we wrote this page.

Write it down in `data/ai-mistakes.md`:

```md title="data/ai-mistakes.md"
## The average had no test
- What the tool delivered: measure.ts with tests that all passed
- What was wrong: average() could be broken, and everything stayed green
- How I noticed: mutate.ts, line 22 survived
- What I do now: run mutate.ts on every file that calculates something
```

The third line matters most. "I had a feeling" doesn't help next time. A command does.

**Check:** does your entry have a proof that somebody else could repeat?

## Write down what is tested

Add this to your README, with your own numbers:

```md title="README.md (add this)"
## Tests

- `npm run check`: lint, types and all unit tests
- `npm run smoke`: 14 checks on the running app, as two different people
- `scripts/mutate.ts`: breaks one file on purpose, to test the tests

Not tested: a real model, Safari, several people at the same moment.
```

Run `npm run check` once more, and save everything with Git.

**You've finished Day 20.** You don't only have tests now. You know what they're worth.

:::note{title="How this was tested"}
All mutation numbers come from real runs on the code of this course. All 14 smoke checks passed with the finished build and the stand-in, and Git found the planted commit. The part "Catch an AI tool" with a real coding tool was not tried for this page.
:::
