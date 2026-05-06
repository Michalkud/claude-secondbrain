# Tools

Companion programs that run alongside the SecondBrain vault. Each is independent and can be installed/run on its own.

| Tool | Stack | What it does |
|------|-------|--------------|
| [`brainfeed-fetch`](./brainfeed-fetch) | Node + TypeScript CLI | Pulls RSS feeds and YouTube channels into `brainfeed/inbox/` as markdown notes. Deduplicates against existing items. |
| [`brainfeed-server`](./brainfeed-server) | Node Express | Tiny REST API that serves vault markdown to other tools. |
| [`brainfeed-web`](./brainfeed-web) | Next.js + Tailwind | Web dashboard for triaging, scoring, and curating BrainFeed inbox items. |
| [`instagram-publisher`](./instagram-publisher) | Node CLI | Reads Instagram drafts written by the `instagram-batch` skill and publishes them via the Meta Graph API. |
| [`xtts-tts`](./xtts-tts) | Python + XTTS-v2 | Generates podcast audio from BrainFeed scripts using voice-cloned TTS. |

The vault works without any of these — they're optional power-ups for the BrainFeed and Instagram skills.
