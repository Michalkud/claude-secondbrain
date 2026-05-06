# brainfeed-web

Next.js dashboard for triaging the BrainFeed inbox — score items, mark them read, queue them for podcast generation.

Sister tool to [`brainfeed-server`](../brainfeed-server) (the API) and [`brainfeed-fetch`](../brainfeed-fetch) (the ingestion CLI).

## Install + run

```bash
cp .env.example .env.local   # set VAULT_PATH
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

- Next.js 15 (App Router)
- Tailwind CSS
- Reads markdown directly from the vault filesystem (via `gray-matter`)

## Deploy

A `Dockerfile` and `docker-compose.yml` are included for self-hosted deploys. Mount your vault into the container and set `VAULT_PATH=/vault`.
