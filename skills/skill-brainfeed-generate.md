---
type: skill
created: 2026-04-11
tags: [workflow, brainfeed, generate, article, podcast]
status: active
---
# Skill: BrainFeed Generate

## Trigger
`/brainfeed-generate --slug <slug> --kind <article|video> --output <article|podcast> --job-id <id>`

## Purpose
Generate a learning-optimized article or podcast episode from a scored brainfeed item. Called by the brainfeed-web `/api/generate` endpoint. Updates job status in `brainfeed/jobs.md` throughout execution.

## Before You Start
1. Parse arguments: `--slug`, `--kind`, `--output`, `--job-id`
2. Read the source note from `brainfeed/articles/<slug>.md` or `brainfeed/videos/<slug>.md`
3. If the note doesn't exist, update job status to "error" in `brainfeed/jobs.md` and exit
4. Update job status to "running" in `brainfeed/jobs.md`

## Step 1: Fetch Full Source Content

### For Articles (`--kind article`)
1. Read `source-url` from the note's frontmatter
2. Fetch the full article text from the URL
3. Extract main content (strip navigation, ads, sidebars)
4. If fetch fails, use the existing scored note content as fallback

### For Videos (`--kind video`)
1. Read `video-id` from the note's frontmatter
2. Fetch transcript:
   ```bash
   yt-dlp --write-auto-sub --sub-lang en --skip-download --output "/tmp/%(id)s" "https://youtube.com/watch?v=${videoId}"
   ```
3. Read the `.en.vtt` file from `/tmp/${videoId}.en.vtt`
4. Clean transcript: strip timestamps, deduplicate repeated lines, normalize whitespace
5. If transcript unavailable, use the video description from the scored note
6. Clean up temp files: `rm -f /tmp/${videoId}.*`

## Step 2: Generate Content

### If `--output article`: Generate Learning Article

Write `brainfeed/generated/<slug>.md` with this structure:

#### Frontmatter
```yaml
---
type: brainfeed-generated-article
created: YYYY-MM-DD
source-slug: "<original-slug>"
source-kind: article|video
source-url: "<url>"
title: "<article title>"
reading-time: <estimated minutes>
tags: [brainfeed, generated, <topic-tags>]
topics: [<topic-slugs from source note>]
status: ready
---
```

#### Content Structure

```markdown
# <Title>

> [!tldr] Key Takeaway
> One-sentence core insight — the single most important thing to remember.

## Overview

2-3 paragraphs summarizing the core argument, why it matters, and what the reader will learn.

## Concept Map

```mermaid
graph TD
    A[Central Concept] --> B[Sub-concept 1]
    A --> C[Sub-concept 2]
    B --> D[Detail]
    C --> E[Detail]
```

## Core Concepts

### 1. <Concept Name>

Explanation with concrete examples and evidence.

> [!example] Practical Example
> A specific, actionable example demonstrating this concept.

### 2. <Concept Name>

...

(3-5 core concepts typical)

## How It Works

```mermaid
flowchart LR
    A[Input] --> B[Process] --> C[Output]
```

Explain the process, system, or workflow. Use a flowchart or sequence diagram.

## Decision Framework

```mermaid
flowchart TD
    Start[Question?] --> Q1{Condition 1?}
    Q1 -->|Yes| A1[Action A]
    Q1 -->|No| Q2{Condition 2?}
    Q2 -->|Yes| A2[Action B]
    Q2 -->|No| A3[Action C]
```

When applicable: a decision tree or comparison table helping the reader apply what they learned.

## Key Takeaways

1. **<Takeaway 1>** — One sentence explanation
2. **<Takeaway 2>** — One sentence explanation
3. **<Takeaway 3>** — One sentence explanation

## Source

[Read original](<source-url>) · Generated from BrainFeed score: <score>/100
```

#### Article Generation Rules
- Target 8-15 minute reading time (~1500-3000 words)
- Include 2-4 Mermaid diagrams: at minimum a concept map and one process/decision diagram
- Mermaid diagram types to use: `graph TD/LR`, `flowchart TD/LR`, `sequenceDiagram`, `mindmap`, `timeline`, `quadrantChart`
- Keep diagrams to 5-12 nodes — clarity over completeness
- Use Obsidian callouts: `[!tldr]`, `[!example]`, `[!tip]`, `[!info]`
- Write for learning retention: concrete examples, analogies, structured progression from simple to complex
- Do NOT copy text verbatim from the source — synthesize and restructure for learning
- For YouTube videos: leverage the transcript to extract quotes, examples, and specific data points the description might miss

### If `--output podcast`: Queue for Podcast

1. Add the item to `brainfeed/queue.md` under `## Queued`:
   ```
   - [[brainfeed/articles/YYYY-MM-DD-slug]] | score: XX | requested: YYYY-MM-DD
   ```
2. Set `podcast-queued: true` in the source note's frontmatter
3. If there are now 3+ items in the queue, inform the user that `/brainfeed-podcast` can be run

## Step 3: Update Engagement Profile

Read `brainfeed/engagement.md`. If it doesn't exist, create it:

```markdown
---
type: brainfeed-engagement
updated: YYYY-MM-DD
---
# Engagement Profile

## Topic Signals

| Topic | Generations | Last Generated | Boost |
|-------|-------------|----------------|-------|
```

For each topic in the source note's `topics` and `matched-interests` frontmatter:
1. If topic exists in table: increment Generations, update Last Generated, recalculate Boost
2. If topic is new: add row with Generations=1

**Boost formula:** `min(15, generations * 3)`

**Decay:** If a topic's Last Generated is more than 30 days ago, halve its boost (minimum 1).

Update the `updated` field in frontmatter to today's date.

## Step 4: Update Job Status

Update the job entry in `brainfeed/jobs.md`:
- Set `status: done`
- Add `completed: <ISO timestamp>`
- If any step failed: set `status: error` and add `error: <message>`

Move completed/errored jobs from `## Active` to `## Completed`.

## Step 5: Log

Append to `brainfeed/log.md`:
```
### Generate: [date] [time]
- Source: [[brainfeed/articles/<slug>]] or [[brainfeed/videos/<slug>]]
- Output: article|podcast
- Job ID: <id>
- Status: done|error
- Generation time: <duration>
```

## Rules
- Always update job status in `brainfeed/jobs.md` — the web UI polls this for progress
- If fetching source content fails, fall back to the scored note content — never skip generation entirely
- Generated articles go to `brainfeed/generated/` — never overwrite source notes in `articles/` or `videos/`
- Clean up all temp files (yt-dlp downloads) after processing
- Mermaid diagrams must use valid syntax — test mentally before writing
- The engagement profile update happens for BOTH article and podcast outputs
