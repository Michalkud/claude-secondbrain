---
type: skill
created: 2026-04-10
tags: [workflow, brainfeed, setup]
status: active
---
# Skill: BrainFeed Setup

## Trigger
`/brainfeed-setup` or "set up BrainFeed", "bootstrap BrainFeed"

## Purpose
One-time bootstrap of BrainFeed from the user's existing data. Parse AI chat exports, browser bookmarks, or YouTube history to extract interests and generate a personalized feed configuration.

## Before You Start
1. Read `CLAUDE.md` for vault conventions.
2. Check if `brainfeed/` already exists with config files — if so, ask user if they want to reset or update.
3. Ask user what input sources they have available:
   - Claude conversation export (JSON from claude.ai → Settings → Export)
   - ChatGPT conversation export (JSON from Settings → Data controls → Export)
   - Browser bookmarks (Chrome/Firefox HTML export)
   - YouTube watch history (Google Takeout)
   - Manual: answer questions about interests

## Step 1: Parse Input Sources

### For Claude/ChatGPT exports:
1. Read the JSON export file
2. Extract all **user messages** (ignore assistant responses)
3. Identify recurring topics via keyword frequency + clustering
4. Track: technologies mentioned, questions asked, projects discussed
5. Note topics with high engagement (long conversations, follow-ups)

### For browser bookmarks:
1. Parse the HTML bookmarks file
2. Extract URLs and folder names
3. Categorize by domain (tech blogs, news, reference, social)

### For YouTube history:
1. Parse the JSON/HTML watch history
2. Extract channel names and video titles
3. Identify recurring channels and topic patterns

### For manual input:
Ask the user these questions (accept any subset):
1. What are your top 3 professional interests right now?
2. What technologies do you use daily?
3. What are you trying to learn?
4. What topics do you find yourself reading about most?
5. What YouTube channels do you watch regularly?
6. What newsletters or blogs do you subscribe to?
7. Any topics you want to explicitly avoid?

## Step 2: Build Interest Profile

1. Merge signals from all input sources
2. Cross-reference with existing vault content (read `index.md`, scan wiki/ tags and titles)
3. Rank topics by: frequency x recency x depth-of-engagement
4. Identify anti-interests (topics explicitly avoided or never engaged with)
5. Write `brainfeed/interests.md`:
   - Weighted table: Rank, Topic, Weight (1-10), Keywords, Related Wiki pages
   - Anti-interests section
   - Domain cluster mermaid diagram

## Step 3: Suggest Sources

Based on the interest profile:
1. Suggest 10-15 RSS feeds matched to top interests
2. Suggest 5-8 YouTube channels
3. Use WebFetch to verify each feed URL returns valid XML/content
4. Remove any that return errors
5. Write `brainfeed/sources.md` with verified feeds

## Step 4: Create Config Files

Write these if they don't exist:
- `brainfeed/schedule.md` — default thresholds and voice config
- `brainfeed/queue.md` — empty queue
- `brainfeed/log.md` — initial log entry

Create directories if missing:
- `brainfeed/inbox/`, `brainfeed/inbox/archive/`
- `brainfeed/articles/`, `brainfeed/videos/`
- `brainfeed/podcasts/episodes/`, `brainfeed/podcasts/audio/`

## Step 5: Build CLI Tool

```bash
cd tools/brainfeed-fetch && pnpm install && pnpm build
```

Verify: `node tools/brainfeed-fetch/build/index.js --help`

## Step 6: First Fetch

Run `/brainfeed-fetch` to populate the inbox, then run `/brainfeed-score` to generate the first batch of rich notes.

## Step 7: Log

Append to `brainfeed/log.md`:
```
### Setup: BrainFeed bootstrap
- Input sources: [list what was provided]
- Interests extracted: [count]
- Feeds configured: [count] RSS + [count] YouTube
- First fetch: [count] items
- First score: [count] above threshold
```

## Rules
- Never overwrite existing config files without asking
- Verify feed URLs before adding to sources.md
- Keep interest weights between 1-10 (integer)
- All files follow vault conventions (frontmatter, kebab-case, wikilinks)
