# Copy an answer with its sources

## Goal
A reader can copy an answer as plain text and paste it into an email, with a list of the sources.

## Requirements
Write `answerAsText(text, sources)` in `src/lib/copy-answer.ts`. A source is `{ number, where }`.

1. After the text: an empty line, `Sources:`, then one line for each source, such as `[1] handbook.pdf, page 2`.
2. List only the sources that the text uses.
3. Number them again from 1, in the order in which they first appear in the text. Change the text to match.
4. Remove a number from the text if there is no such source.
5. If no source is left, return only the text.

## Examples
- `Links last 30 minutes [2].` with sources 1 and 2 gives `Links last 30 minutes [1].` and a list with one line.
- `I don't know based on the provided documents.` stays exactly as it is.

## Not part of this
No changes to how answers are made or checked. No new packages.

## Files you may change
`src/lib/copy-answer.ts` only. The tests exist already. Don't change them.

## Done means
`npx tsx --test tests/copy-answer.test.ts` and `npx tsc --noEmit` pass. Show me both outputs.
