---
type: skill
created: 2026-04-06
tags: [workflow, query, wiki]
status: active
---
# Skill: Query

## Trigger
Any question about the vault's knowledge, or "search the wiki for...", "what do we know about...", etc.

## Purpose
Answer questions by searching and synthesizing from wiki pages. Strong answers may become new wiki pages, compounding knowledge.

## Before You Start
1. Read `index.md` to find relevant pages.
2. Read the tail of `log.md` for recent context.

## Step 1: Find Relevant Pages

Scan `index.md` for pages related to the question. Consider:
- Direct matches (question about a project → read that project's pages)
- Indirect matches (question about a technology → check concepts, decisions, project pages that use it)
- If index doesn't cover it, search `wiki/` files directly

## Step 2: Read and Synthesize

Read the relevant wiki pages. Synthesize an answer that:
- Cites specific wiki pages with `[[wikilinks]]`
- Distinguishes between what the wiki states vs. what might need verification
- Notes any gaps in the wiki's coverage of the topic

## Step 3: Consider Wiki Page Creation

If the answer is:
- **Substantial** (more than a paragraph of synthesized knowledge)
- **Reusable** (likely to be asked again or referenced by other pages)
- **Novel** (not already covered by an existing page)

Then create a new wiki page:
1. Choose the right category (`concepts/`, `entities/`, `decisions/`, `processes/`)
2. Write with proper frontmatter and `[[wikilinks]]`
3. Update `index.md`

## Step 4: Log

Append to `log.md`:
```
### Query: [brief description of question]
- Searched: [list of wiki pages consulted]
- Answer: [1-2 sentence summary of the answer]
- Created: [new wiki page, if any]
```

## Rules
- Always cite wiki pages when answering
- Don't guess — if the wiki doesn't cover something, say so
- Prefer synthesizing from multiple pages over quoting a single page
- Creating a wiki page from a query is optional, not mandatory
