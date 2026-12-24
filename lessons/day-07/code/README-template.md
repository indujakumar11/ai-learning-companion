# AI chat

A chat app for React developers who are learning about AI. It runs on your own computer with Ollama.

## What it does

- Shows the answer word by word, with a Stop button.
- Keeps the chat in this browser after a reload.
- Limits message size, messages per visitor and tokens per day.

## How to run

You need Node.js and Ollama.

```bash
ollama pull qwen3:8b
npm install
npm run dev
```

Open http://localhost:3000. The settings are optional: copy `.env.example` to `.env.local`.

No Ollama? Run `npm run fake`, and set `OLLAMA_HOST=http://localhost:4010` in `.env.local`.
The fake repeats your message. It is not a model.

## How it works

Browser → `/api/chat` on the Next.js server → Ollama. The browser never sees Ollama's address.
The route checks the request, the visitor's limit and the daily budget before it calls the model.

## Tests

`npm test` runs 5 tests without a model. `npm run smoke` checks the running app against the fake Ollama.

## Limits

- Tested with a fake model server. Answer quality has not been measured.
- The limits are kept in memory. They reset on restart and are not shared between servers.
- Visitors are told apart by IP address, which can be shared or faked.
