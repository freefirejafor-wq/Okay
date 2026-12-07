---
title: CinePulse
emoji: 🎬
colorFrom: red
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

# CinePulse (Okay)

Node.js + Express + React/Vite server ready for **Hugging Face Spaces (Docker)**.

## Hugging Face Spaces Secrets / Variables
Configure these in **Space Settings → Variables and secrets** (never commit secrets into the repo):

- `ADMIN_API_SECRET`
- `CLOUDFLARE_WORKER_URL`
- `CF_WORKER_SECRET`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_ADMIN_IDS`
- `TELEGRAM_WEBHOOK_SECRET`
- `MLBD_CUSTOM_ORIGIN` (optional)
- `APP_URL` (optional — auto-detected from `SPACE_HOST` on Hugging Face Spaces)
