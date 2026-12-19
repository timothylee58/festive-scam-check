# 🎄 Festive Scam Check

Upload a screenshot of a suspicious delivery SMS, gift-card email or parcel notice and get a scam verdict, the red flags behind it, and what to do next. Built for the Merry Shipmas hackathon (Nebius track).

## How it works

```
Browser (Next.js page)
  └─ shrinks screenshot to ≤1600px  ──POST /api/check (multipart)──▶  Next.js route handler
                                                                       ├─ validates type/size (≤4 MB)
                                                                       ├─ sends image to Nebius Token Factory (vision model, OpenAI-compatible API)
                                                                       └─ returns { verdict, confidence, red flags, advice } + model name + latency
```

- The API key stays on the server. Images are forwarded to the model and never stored.
- The model is asked for strict JSON, which the server validates and normalises before it reaches the UI.

## Run locally

```bash
npm install
cp .env.example .env.local   # then paste your Nebius API key into .env.local
npm run dev
```

Open http://localhost:3000 and click **Try a fictional fake parcel SMS**.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · Nebius Token Factory (`google/gemma-3-27b-it` by default, override with `NEBIUS_MODEL`).

## Features

- Upload or drag in a screenshot, or try the built-in fictional sample
- Country picker (MY, SG, ID, PH, UK, US) feeds local scam patterns to the model and shows the right place to report
- Answers in English, Bahasa Melayu, 中文 or Bahasa Indonesia
- Shareable warning card (PNG, uses the phone share sheet when available) and copyable warning text

## Cloudflare

The app runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare). Settings are in `wrangler.jsonc`.

To try it locally in the Workers runtime, let Wrangler read the same key file, then start the preview:

```bash
ln -s .env.local .dev.vars
npm run preview
```

To deploy, set the key once as a secret, then deploy:

```bash
npx wrangler secret put NEBIUS_API_KEY
npm run deploy
```

Always deploy with `npm run deploy`. OpenNext copies `.env.local` into the Worker code, and `scripts/strip-env.mjs` removes it again as part of that command.

`/api/check` allows about 5 checks a minute per visitor and 30 a minute overall, counted separately in each Cloudflare location. Scripts can get around this.

The hard limit is `DAILY_CHECK_LIMIT` in `wrangler.jsonc`: 500 checks a day for everyone together, counted in one Durable Object (`cloudflare/dailyCounter.mjs`) and reset at midnight UTC. Only checks that reach the model count. It limits the number of checks, not the cost, so set a budget in Nebius too.

These limits don't apply in `npm run dev` or `npm start`.

## Roadmap

- Public deploy
- Next fixes: see [docs/edge-cases.md](docs/edge-cases.md)

The sample screenshot in `public/samples` is fictional: the courier, number and link are made up.
