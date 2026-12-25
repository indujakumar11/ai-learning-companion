# pdf-chat

A Next.js app that answers questions about a person's own PDFs, with sources.

## Commands
- Tests: `npm test`. One file: `npx tsx --test tests/answer.test.ts`
- Types: `npx tsc --noEmit`. Lint: `npm run lint`

## Rules
- Every database query for documents needs the owner's id. It comes from the session, never from the request.
- Never log questions, answers or text from documents. Log counts and names of problems.
- Never read or change `.env.local`.
- Answers are shown as text. No HTML from a model.
- Don't add packages without asking.

## Finished means
Tests, types and lint pass, and you show me the output. Don't change a test to make it pass.
