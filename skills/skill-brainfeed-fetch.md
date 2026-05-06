---
type: skill
created: 2026-04-10
tags: [workflow, brainfeed, fetch]
status: active
---
# Skill: BrainFeed Fetch

## Trigger
`/brainfeed-fetch` or "fetch new content", "pull feeds", "update brainfeed"

## Purpose
Pull new content from configured RSS feeds and YouTube channels into `brainfeed/inbox/`. Uses the Node.js CLI tool for reliable RSS/XML parsing and yt-dlp for YouTube metadata.

## Before You Start
1. Read `brainfeed/sources.md` — verify feeds are configured.
2. Read tail of `brainfeed/log.md` for last fetch time.
3. Verify CLI tool is built: check `tools/brainfeed-fetch/build/index.js` exists. If not, run:
   ```bash
   cd tools/brainfeed-fetch && pnpm install && pnpm build
   ```

## Step 1: Run the Fetch CLI Tool

Execute:
```bash
node tools/brainfeed-fetch/build/index.js \
  --vault . \
  --sources brainfeed/sources.md
```

The CLI tool:
- Reads `brainfeed/sources.md` for feed URLs and YouTube channel IDs
- Fetches each RSS/Atom feed, parses XML, extracts new items
- Fetches YouTube channel metadata via yt-dlp
- Writes one `.md` file per item to `brainfeed/inbox/`
- Deduplicates against existing files in inbox/, articles/, videos/
- Outputs JSON summary to stdout

## Step 2: Report Results

Parse the CLI output and report to the user:
- Total new items fetched (articles, videos, shorts)
- Any feed errors (unreachable, parse failures)
- Current inbox size (total pending items)

## Step 3: Auto-Score (Optional)

If `brainfeed/schedule.md` has `auto_score_after_fetch: true` (or user confirms):
- Proceed to run `/brainfeed-score` workflow

## Step 4: Log

Append to `brainfeed/log.md`:
```
### Fetch: [date] [time]
- Sources checked: [count]
- New items: [N] articles, [N] videos, [N] shorts
- Errors: [list or "none"]
- Inbox total: [N] items pending scoring
- Duration: [time]
```

## Rules
- Never modify source files — only write to `brainfeed/inbox/`
- If the CLI tool fails, report the error and suggest fixes
- Respect the `max_items_per_source` setting from sources.md
