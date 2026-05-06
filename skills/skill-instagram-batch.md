---
type: skill
created: 2026-04-13
tags: [workflow, instagram, content-generation, social-media]
status: active
---
# Skill: Instagram Batch

## Trigger
`/instagram-batch` or "generate instagram posts", "create ig posts", "batch instagram"

## Purpose
Generate a week's worth of Instagram post drafts from vault content. Drafts are saved as markdown files in `brainfeed/instagram/` for the user to review and edit in Obsidian before publishing.

## Before You Start
1. Read `wiki/projects/social-media-strategy.md` — understand pillars, cadence, CTA rotation, hashtag strategy
2. Read `wiki/projects/instagram-post-ideas.md` — the 30 pre-planned post ideas
3. Read `brainfeed/instagram/tracker.md` — see which ideas and sources have already been used
4. Scan `brainfeed/instagram/` for existing drafts — check scheduled dates to avoid conflicts
5. Read `wiki/projects/content-assets-inventory.md` — know what vault content is available

## Step 1: Pick Next 3 Posts

Follow the weekly cadence from strategy:
- **Monday**: Reel (30-90 sec) — pillar A
- **Wednesday**: Carousel (5-7 slides) — pillar B
- **Friday**: Reel (30-90 sec) — pillar C

(Customize the cadence and pillars in your own `social-media-strategy.md`.)

Determine the next week's posting dates.

Selection priority:
1. First use unused ideas from `instagram-post-ideas.md` (in order)
2. When ideas are exhausted, generate new ones from vault content
3. Rotate pillars evenly — check tracker to avoid pillar imbalance
4. Never reuse the same source article for two posts without at least 4 posts between them

## Step 2: Generate Each Draft

For each post, create a file in `brainfeed/instagram/`:

**File name**: `YYYY-MM-DD-short-slug.md` (e.g., `2026-04-14-topic-headline.md`)

### Frontmatter
```yaml
---
type: instagram-post
created: YYYY-MM-DD
scheduled-date: YYYY-MM-DD
pillar: pillar-a | pillar-b | pillar-c | pillar-d
format: reel | carousel
source-article: "[[source-wikilink]]"
idea-number: N  # from instagram-post-ideas.md, or null if generated
status: draft
media: ""  # user fills in after creating visual
posted-date: ""
instagram-id: ""
tags: [instagram, draft, pillar-name]
---
```

### Body Structure — Reel

```markdown
# [Hook Title]

## Caption

[Opening hook — first line must stop the scroll. Max 125 chars visible before "...more"]

[Body — 2-3 short paragraphs. Tell a micro-story or teach one concept. Use line breaks for readability.]

[CTA — one clear action from the CTA rotation]

---

## Hashtags

[15-20 hashtags in a single block, mix of:]
[- 5-7 niche tags for your specific topic]
[- 5-7 broad tags for your category]
[- 2-3 local tags if relevant]

---

## Visual Direction

**Format**: Reel (30-60 sec)
**Setting**: [where to film]
**What to show**: [specific movements, demos, or talking points]
**Text overlay**: [key text to add in CapCut]
**Audio**: [original audio / trending sound / voiceover]

---

## Source Material

Key points from [[source-article]] to reference:
- [bullet point 1]
- [bullet point 2]
- [bullet point 3]
```

### Body Structure — Carousel

```markdown
# [Hook Title]

## Caption

[Opening hook — first line must stop the scroll]

[Body — expand on the carousel topic, add personal angle]

[CTA — one clear action]

---

## Hashtags

[Same structure as Reel]

---

## Slides

### Slide 1 (Hook)
**Text**: [Question or bold statement that stops the scroll]
**Visual**: [Dark background, large text]

### Slide 2
**Text**: [Key point 1]
**Visual**: [Simple visual or icon]

### Slide 3
**Text**: [Key point 2]
**Visual**: [Simple visual or icon]

### Slide 4
**Text**: [Key point 3]
**Visual**: [Simple visual or icon]

### Slide 5
**Text**: [Key point 4 or deeper explanation]
**Visual**: [Simple visual or icon]

### Slide 6 (Optional)
**Text**: [Summary or additional point]
**Visual**: [Simple visual]

### Slide 7 (CTA)
**Text**: [Clear CTA — "DM me ASSESS" or similar]
**Visual**: [Brand colors, contact info]

---

## Source Material

Key points from [[source-article]] to reference:
- [bullet point 1]
- [bullet point 2]
- [bullet point 3]
```

## Step 3: Read Source Content

For each post, read the actual source article from the vault to extract specific facts, quotes, data points, and talking points. Don't generate generic content — use real data from the vault.

Generic pattern — adapt to your domain:
- For long-form articles in `brainfeed/generated/`: extract key statistics, mechanisms, and practical implications; use concept maps and takeaways as carousel content
- For lecture or talk notes: extract specific techniques, frames, and quotable lines; reference slide images from `_attachments/` where relevant
- For personal story / point-of-view content: reference your own profile page in `wiki/entities/` and `wiki/self/` notes — each may have a `## Content Angles` section with ready-to-use post ideas
- Keep raw and authentic — drafts should feel like rough personal notes, not polished copy

## Step 4: Update Tracker

After generating all drafts, update `brainfeed/instagram/tracker.md`:
- Add entries for each generated post (date, slug, idea number, source, pillar)
- Mark used idea numbers as consumed

## Step 5: Log

Append to `log.md`:
```
### Instagram Batch: [date]
- Posts generated: [count]
- Scheduled: [dates]
- Pillars: [list]
- Sources used: [list]
```

## Rules
- Captions in your primary language; optionally add a second-language line at the end for local reach
- First line of caption = hook (must work in preview, max ~125 chars)
- Every post has exactly one CTA — rotate between options in strategy
- Hashtags: 15-20 per post, mixed niche/broad/local
- Never generate media (images/video) — only provide direction for the user to create them
- Drafts should feel like a starting point, not finished copy — the user adds personal voice
- Check tracker before generating to avoid duplicates
- File names must be globally unique across the vault (kebab-case)
