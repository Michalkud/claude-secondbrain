---
type: skill
created: 2026-04-10
tags: [workflow, brainfeed, digest]
status: active
---
# Skill: BrainFeed Digest

## Trigger
`/brainfeed-digest` or "run daily digest", "brainfeed update", "morning briefing"

## Purpose
Convenience command that runs the full BrainFeed pipeline: fetch → score → podcast.

## Before You Start
1. Read `brainfeed/sources.md` — verify feeds exist.
2. Read `brainfeed/schedule.md` — note thresholds.

## Step 1: Fetch

Read and follow `skills/skill-brainfeed-fetch.md` steps exactly.

If fetch produces 0 new items, inform user and stop (nothing new to process).

## Step 2: Score

Read and follow `skills/skill-brainfeed-score.md` steps exactly.

## Step 3: Podcast (conditional)

Read `brainfeed/queue.md`. If the queue has **3 or more items**:
- Read and follow `skills/skill-brainfeed-podcast.md` steps exactly.

If queue has fewer than 3 items:
- Skip podcast generation
- Report: "Queue has [N] items — need at least 3 for a podcast episode."

## Step 4: Summary

Report final stats:
- Items fetched
- Items scored (above/below threshold)
- Podcast generated (yes/no, duration if yes)
- Current queue size
- Graph maintenance: topic hubs updated, concept pages created, wiki pages linked

## Flags

The user may pass flags:
- `--no-podcast` → skip Step 3 entirely
- `--topic "X"` → in Step 2, only score items matching topic X
- `--quick` → use `solo` podcast style with `briefing` format (shorter, faster)

## Rules
- Run steps sequentially — each depends on the previous
- Stop early if a step produces no output (no items to score, no items to podcast)
- Always complete the log entry even if stopping early
