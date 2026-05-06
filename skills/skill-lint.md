---
type: skill
created: 2026-04-06
tags: [workflow, lint, wiki, maintenance]
status: active
---
# Skill: Lint

## Trigger
"Lint the wiki", "health check", "check for issues", or periodically as part of maintenance.

## Purpose
Identify and fix inconsistencies, orphans, stale claims, and gaps in the wiki. Keep the knowledge base healthy.

## Before You Start
1. Read `index.md` fully.
2. Read the tail of `log.md` for recent changes.

## Checks to Perform

### 1. Index ↔ Wiki Consistency
- Every page listed in `index.md` should exist as a file in `wiki/`
- Every file in `wiki/` should be listed in `index.md`
- Report any mismatches

### 2. Unprocessed Sources
- Search `sources/` for files with `ingested: false` in frontmatter
- List them — these need ingesting

### 3. Orphan Pages
- Find wiki pages with no incoming `[[wikilinks]]` from other pages
- These may need cross-linking or may indicate stale content

### 4. Missing Cross-Links
- Look for wiki pages that mention concepts or entities by name but don't link to their pages
- Suggest adding `[[wikilinks]]`

### 5. Missing Entity/Concept Pages
- Scan wiki pages for frequently mentioned people, companies, or technologies that don't have their own entity/concept page
- Suggest creating them

### 6. Stale Claims
- Check if any wiki pages reference outdated information
- Cross-reference with sources where possible
- Flag anything that looks outdated

### 7. Contradictions
- Look for wiki pages that make conflicting claims
- Report with specific quotes from each page

### 8. Frontmatter Compliance
- Every note should have: `type`, `created`, `tags`, `status`
- File names should be `lowercase-kebab-case.md`
- Tags should be `lowercase-hyphenated`

### 9. BrainFeed Graph Health
- Topic hubs (`brainfeed/topics/`) with 0 items → suggest removal or note as dormant
- Concept pages with `brainfeed-sourced` tag but 0 inbound wikilinks → flag as orphans
- Brainfeed scored notes (`articles/`, `videos/`) with 0 outbound wikilinks → flag as disconnected
- Topic hubs referencing notes that no longer exist → fix broken links in the items table
- Concept pages whose source items were all archived (score dropped below threshold) → flag for review
- Wiki pages with stale `## BrainFeed Discoveries` entries (older than 90 days) → clean up

## Report Format

Present findings as a checklist:

```
## Lint Report — [date]

### Issues Found
- [ ] **Missing from index**: `wiki/concepts/mediapipe.md` exists but not in index.md
- [ ] **Orphan page**: `wiki/decisions/tech-stack-decisions.md` has no incoming links
- [ ] **Unprocessed source**: `sources/clippings/some-article.md` (ingested: false)
- [ ] **Missing entity**: "Railway" mentioned 5 times but no entity page
- [ ] **Stale claim**: [[movement-analysis-setup]] lists React 19.2 — verify current version

### Auto-Fixed
- [x] Added `wiki/concepts/inverse-kinematics.md` to index.md
- [x] Added [[ros2]] link to [[acme-robot-arm]]

### Suggestions
- Consider creating [[acme-robotics]] entity page
- Consider creating [[motion-planning]] concept page
```

## Step: Fix What Can Be Auto-Fixed

For safe, non-destructive fixes:
- Add missing pages to `index.md`
- Add obvious cross-links between pages
- Fix frontmatter that's clearly wrong (missing fields, wrong type)

For anything ambiguous, report it and let the user decide.

## Step: Log

Append to `log.md`:
```
### Lint: Health check
- Issues found: X
- Auto-fixed: Y
- Needs attention: Z
- Details: [brief summary of major findings]
```

## Rules
- Never delete wiki pages during lint — only report
- Never modify `sources/` files
- Auto-fix only safe, non-destructive changes
- When in doubt, report rather than fix
