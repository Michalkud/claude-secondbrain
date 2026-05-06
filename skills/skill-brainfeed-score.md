---
type: skill
created: 2026-04-10
tags: [workflow, brainfeed, score]
status: active
---
# Skill: BrainFeed Score

## Trigger
`/brainfeed-score` or "score inbox", "rate articles", "process brainfeed inbox"

## Purpose
Score inbox items against the vault interest profile. Generate visually rich Obsidian notes for items above threshold. Queue high-scoring items for podcast generation.

## Before You Start
1. Read `brainfeed/interests.md` — understand the interest profile AND the Tag Taxonomy section (topic slugs, domains).
2. Read `brainfeed/schedule.md` — note `relevance_threshold` and `podcast_threshold`.
3. Read `brainfeed/engagement.md` — note which topics the user has previously generated content for. Topics with higher engagement boost should receive a scoring bonus (add the boost value to the Interest Match component in Step 1).
4. Read `index.md` — know what wiki pages exist for cross-linking.
5. Scan `brainfeed/articles/` and `brainfeed/videos/` — build a topic map: for each existing scored note, record its `topics` and `tags` frontmatter. This is needed for inter-item linking (Related section) and concept creation thresholds.
6. Scan `brainfeed/topics/` — know which topic hubs already exist.
7. List all files in `brainfeed/inbox/` (exclude `archive/` subdirectory).
8. If no inbox items exist, inform user and suggest running `/brainfeed-fetch` first.

## Step 1: Score Each Item

Process inbox items in batches of 10 (to manage token budget).

For each item:
1. Read the inbox note
2. Score 0–100 based on:
   - **Interest match** (40%): How closely does this match topics in interests.md? Add engagement boost from `engagement.md` — if the item's topics match an engaged topic, add the boost value (capped at +15) to this component before weighting.
   - **Novelty** (25%): Does this cover something not already in the vault?
   - **Actionability** (20%): Can the user do something with this information?
   - **Source quality** (15%): Is this from a reputable, high-signal source?
3. Identify matched interests from the profile
4. Identify connections to existing wiki pages

## Step 2: Generate Rich Notes (score >= threshold)

For items scoring **at or above** `relevance_threshold`:

### Articles → `brainfeed/articles/{date}-{slug}.md`

```yaml
---
type: brainfeed-article
created: YYYY-MM-DD
published: [from inbox item]
source: "[feed name]"
source-url: "[article URL]"
score: [0-100]
matched-interests: [list]
topics: [topic-slug-1, topic-slug-2]  # from Tag Taxonomy in interests.md
tags: [brainfeed, article, topic1, topic2]
status: unread
podcast-queued: false
---
```

The `topics` field uses slugs from the Tag Taxonomy table in `interests.md` (e.g., `ai-agents`, `three-js`, `mcp-servers`). This maps notes to topic hub pages. The `tags` field remains freeform for Obsidian's tag pane.

Body structure:
```markdown
# [Article Title]

> [!tldr] Key Insight
> 2-3 sentence summary — the single most valuable takeaway.

> [!metric] Quick Stats
> | Metric | Value |
> |--------|-------|
> | Reading time | X min |
> | Relevance | score/100 |
> | Source | [name] |
> | Published | YYYY-MM-DD |

## Summary

3-5 paragraph summary capturing the core argument, evidence, and implications.

## Key Points

> [!example] 1. [Point title]
> Explanation with specific evidence or data from the article.

> [!example] 2. [Point title]
> Another key point.

(3-5 key points typical)

## Connections

> [!tip] Why this matters to you
> - Directly relevant to [[existing-wiki-page]] because...
> - Connects to [[another-page]] — consider...
> - Potential application for [[project-page]]
> - Topic hub: [[brainfeed/topics/topic-slug]]

## Related

> [!abstract] Related in BrainFeed
> - [[YYYY-MM-DD-other-article-slug]] — also covers [shared topic]
> - [[YYYY-MM-DD-another-slug]] — related [connection reason]

## Source

[Read original]([url]) · BrainFeed score: [score]/100
```

### Related Section Rules

The `## Related` section links brainfeed notes to each other, building inter-item graph edges:
- Search the topic map (built in "Before You Start" step 4) for items sharing 2+ tags or topics with the current item
- Prefer items from the last 30 days
- Maximum 3 related items per note
- Each link includes a one-line reason for the connection
- If no related items exist, **omit the section entirely** (no empty Related section)
- Wikilinks to brainfeed notes must reference actual existing files in `articles/` or `videos/`

### Videos → `brainfeed/videos/{date}-{slug}.md`

Same structure as articles, with additions:
- Frontmatter: add `duration`, `channel`, `video-id`, `is-short`, and `topics` (same taxonomy slugs as articles)
- For shorts (duration < 60s): use a condensed format (tldr + 3 bullet points only)
- Fetch transcript if available:
  ```bash
  yt-dlp --write-auto-sub --sub-lang en --skip-download --output "/tmp/%(id)s" "[url]"
  ```
  If transcript exists, include as collapsible section:
  ```markdown
  <details>
  <summary>Full transcript</summary>
  
  [transcript content]
  
  </details>
  ```

### Mermaid Diagrams

If the content describes a system, architecture, process, or relationship:
- Add a `## Concept Map` section with a mermaid diagram
- Use `graph LR` or `graph TD` as appropriate
- Keep diagrams to 5-10 nodes maximum

## Step 3: Archive Low-Scoring Items

For items scoring **below** `relevance_threshold`:
- Move to `brainfeed/inbox/archive/`
- Add `score: [value]` to the item's frontmatter
- Do not generate a rich note

## Step 4: Update Podcast Queue

For items scoring **at or above** `podcast_threshold`:
- Append to `brainfeed/queue.md` under `## Queued`:
  ```
  - [[brainfeed/articles/YYYY-MM-DD-slug]] | score: XX
  ```
- Set `podcast-queued: true` in the note's frontmatter

## Step 5: Clean Up Inbox

Delete processed items from `brainfeed/inbox/` (they now exist as rich notes in articles/ or videos/, or in archive/).

## Step 5.5: Graph Maintenance

After all items are scored and notes generated, perform these graph maintenance tasks. This step builds the interconnected knowledge graph.

### 5.5a: Update Topic Hubs

For each interest topic in `brainfeed/interests.md` with **weight >= 5**:

1. Determine the topic slug from the Tag Taxonomy table
2. Scan ALL scored notes (`articles/` + `videos/`) for items matching this topic (check `matched-interests`, `topics`, and `tags` frontmatter)
3. Create or overwrite `brainfeed/topics/{topic-slug}.md`:

```yaml
---
type: brainfeed-topic
created: YYYY-MM-DD
updated: YYYY-MM-DD
topic: "Topic Name"
domain: "domain-name"
interest-weight: N
item-count: N
tags: [brainfeed, topic-hub, topic-slug]
status: active
---
```

Body structure:
```markdown
# {Topic Name}

> [!info] Topic Hub
> Interest weight: {N}/10 · {count} items · Domain: {domain} · Last updated: {date}

**Wiki pages**: [[existing-wiki-page-1]], [[existing-wiki-page-2]]

## Items

| Date | Title | Score | Type |
|------|-------|-------|------|
| YYYY-MM-DD | [[article-or-video-slug]] | XX | article/video |

## Trend

{1-2 sentences about what's emerging in this space based on the scored items}

## Related Topics

- [[brainfeed/topics/other-topic]] — {connection reason}
```

Rules:
- Sort items table by score (highest first)
- Link Related Topics to other topic hubs that share domain or have connected interests (use Domain Clusters diagram)
- Only create hubs for topics with at least 1 scored item
- If a topic hub exists but has 0 items after this run, keep it but note "No items yet" in the Trend section

### 5.5b: Evaluate Concept Creation

Build a topic mention count from ALL scored items (not just current batch):

```
For each note in brainfeed/articles/ + brainfeed/videos/:
    For each topic in note.frontmatter.topics:
        increment topic_mentions[topic]
```

For each topic where ALL of these are true:
- `topic_mentions[topic] >= 3`
- No existing wiki page covers this topic (check `index.md`)
- The topic matches an interest with weight >= 5

Create `wiki/concepts/{topic-slug}.md`:

```yaml
---
type: concept
created: YYYY-MM-DD
tags: [concept, topic-slug, brainfeed-sourced]
status: active
sources: [brainfeed]
---
```

Body:
```markdown
# {Topic Name}

> [!info] Auto-generated from BrainFeed
> This concept page was created because {N} brainfeed items reference this topic.
> Review and enrich manually as needed.

## Summary

{2-3 paragraph synthesis of what the brainfeed items collectively say about this topic.
Draw from the scored notes' summaries and key points.}

## Key Sources

- [[brainfeed-article-1]] — {one-line summary}
- [[brainfeed-article-2]] — {one-line summary}
- [[brainfeed-article-3]] — {one-line summary}

## Connections

- Related to [[existing-wiki-page]] because...
- Topic hub: [[brainfeed/topics/topic-slug]]

## Open Questions

- {Questions the brainfeed items raise but don't fully answer}
```

After creating concept pages:
- Add them to `index.md` under the `## Concepts (BrainFeed-Sourced)` section
- The `brainfeed-sourced` tag distinguishes auto-created concepts from manually ingested ones

### 5.5c: Bidirectional Wiki Integration

For each existing wiki page that was referenced in the **Connections** section of ANY note in this batch:

1. Read the wiki page
2. Check if it already has a `## BrainFeed Discoveries` section
3. If not, append it before `## Related` (or at the end if no Related section):

```markdown
## BrainFeed Discoveries

| Date | Item | Score | Why Relevant |
|------|------|-------|-------------|
| YYYY-MM-DD | [[article-slug]] | XX | {one-line reason} |
```

4. If the section exists, update the table:
   - Add new items from this batch
   - Remove items older than 90 days
   - Keep maximum 10 entries, sorted by score

**IMPORTANT**: Only add/update the `## BrainFeed Discoveries` section. Never modify any other section of wiki pages during brainfeed scoring.

## Step 6: Log

Append to `brainfeed/log.md`:
```
### Score: [date] [time]
- Items scored: [total]
- Above threshold: [count] ([count] articles, [count] videos)
- Added to podcast queue: [count]
- Archived (below threshold): [count]
- Average score: [value]
- Graph: [N] topic hubs updated, [N] concept pages created, [N] wiki pages linked
```

## Rules
- Process in batches of 10 to avoid token exhaustion
- Always include `> [!tldr]` callout — it's the most important element
- **Wikilink validation**:
  - Wiki pages: must exist in `index.md`
  - Brainfeed notes: must exist as files in `articles/` or `videos/`
  - Topic hubs: always valid (created/updated in Step 5.5a)
- File names: `YYYY-MM-DD-slug.md` where slug is derived from the title
- Tags must be `lowercase-hyphenated`
- `topics` field must use slugs from the Tag Taxonomy in `interests.md`
- For novel topics not yet in wiki AND below the 3-item threshold: show progress in Connections as "emerging topic — [[topic-name]] (N/3 items)"
- Score honestly — don't inflate scores. A generic tech article should be 30-50, not 70+
- Step 5.5 (Graph Maintenance) runs once per scoring session, not per item
- Concept pages use the `brainfeed-sourced` tag — do not use this tag for manually ingested concepts
- When updating wiki pages (Step 5.5c), only touch the `## BrainFeed Discoveries` section
