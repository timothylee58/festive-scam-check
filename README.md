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

Next.js (App Router) · TypeScript · Tailwind CSS · Nebius Token Factory (`Qwen/Qwen2.5-VL-72B-Instruct` by default, override with `NEBIUS_MODEL`).

## Features

- Upload or drag in a screenshot, or try the built-in fictional sample
- Country picker (MY, SG, ID, PH, UK, US) feeds local scam patterns to the model and shows the right place to report
- Answers in English, Bahasa Melayu, 中文 or Bahasa Indonesia
- Shareable warning card (PNG, uses the phone share sheet when available) and copyable warning text

## Roadmap

- Translate the "report it" line into the chosen language
- Public deploy + rate limiting

The sample screenshot in `public/samples` is fictional: the courier, number and link are made up.
