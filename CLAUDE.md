# CLAUDE.md — Wiki Schema

## Context

This is a personal LLM Wiki — a self-maintaining knowledge base for projects, decisions, concepts, and references. The user captures raw material; Claude synthesizes it into a living, cross-linked wiki.

Customize this section with your own context: who you are, your work, your stack. Claude reads this at the start of every session to orient.

## Architecture

This vault follows the **three-layer LLM Wiki pattern** (after Karpathy):

1. **`sources/`** — Immutable raw documents. Claude reads but **never modifies**.
2. **`wiki/`** — LLM-generated knowledge base. Claude owns and maintains all content here.
3. **Schema** — This file (`CLAUDE.md`) + `skills/` + `index.md` + `log.md` define structure and workflows.

The wiki is a **persistent, compounding artifact**. Cross-references and synthesis are pre-built and continuously maintained — not re-derived on each query.

## Folder Map

| Folder | Purpose | Owner |
|--------|---------|-------|
| `sources/inspections/` | Structured captures (e.g. iOS UIInspectorExport) | User (read-only) |
| `sources/clippings/` | Web clips, articles, saved content | User (read-only) |
| `sources/documents/` | PDFs, papers, long-form reference | User (read-only) |
| `sources/raw/` | Unsorted captures, session logs | User (read-only) |
| `wiki/projects/` | Project documentation | Claude |
| `wiki/entities/` | People, companies, organizations | Claude |
| `wiki/concepts/` | Technologies, methodologies, domains | Claude |
| `wiki/decisions/` | Business + technical decisions with rationale | Claude |
| `wiki/processes/` | Step-by-step procedures | Claude |
| `wiki/self/` | Personal insights, values, patterns, beliefs | Claude |
| `skills/` | Claude workflow definitions | Co-owned |
| `inbox/` | Temporary staging area — process quickly | User adds, Claude processes |
| `journal/` | Daily notes (outside the 3-layer model) | User |
| `_templates/` | Obsidian note templates | Co-owned |
| `brainfeed/` | AI content aggregator — articles, videos, podcasts | Claude (via BrainFeed skills) |
| `_attachments/` | Binary files (images, audio) | Auto-managed |

## Conventions

- **Frontmatter**: Every note has YAML frontmatter with `type`, `created`, `tags`, `status`
- **Dates**: `YYYY-MM-DD`
- **File names**: `lowercase-kebab-case.md`
- **Links**: Use `[[wikilinks]]` — Obsidian resolves by filename, not path
- **Tags**: `lowercase-hyphenated`
- **File names must be globally unique** across the vault (no collisions between folders)

## Wiki Page Types

| Type | Where | Frontmatter `type` |
|------|-------|-------------------|
| Project | `wiki/projects/` | `project` |
| Entity (person/company) | `wiki/entities/` | `entity` |
| Concept | `wiki/concepts/` | `concept` |
| Decision | `wiki/decisions/` | `decision` |
| Process | `wiki/processes/` | `process` |
| Self | `wiki/self/` | `self` |
| Summary | `wiki/` (any subfolder) | `summary` |
| Source | `sources/` | `source` |

## Core Operations

### Ingest — Process new sources
Detailed workflow: `skills/skill-ingest.md`
1. Read the source file (from `inbox/` or `sources/`)
2. Classify and move to appropriate `sources/` subfolder if from inbox
3. Write or update wiki pages (summaries, entities, concepts, project pages)
4. Update `index.md` with any new pages
5. Revise related wiki pages that reference affected concepts
6. Append log entry to `log.md`
7. Mark source frontmatter `ingested: true`

**A single source may touch 10-15 wiki pages — this is expected.**

### Query — Answer questions against the wiki
Detailed workflow: `skills/skill-query.md`
1. Read `index.md` to find relevant pages
2. Read relevant wiki pages and synthesize answer
3. If answer is substantial and reusable, create a new wiki page
4. Append log entry to `log.md`

### Lint — Periodic health check
Detailed workflow: `skills/skill-lint.md`
1. Verify every `index.md` entry resolves to an existing file
2. Check every `wiki/` file is listed in `index.md`
3. Find unprocessed sources (`ingested: false`)
4. Identify orphan pages and missing cross-links
5. Flag contradictions or stale claims
6. Report findings, fix what can be auto-fixed
7. Append lint report to `log.md`

### BrainFeed — Content aggregation
Detailed workflows: `skills/skill-brainfeed-*.md`
1. Fetch: Pull new content from RSS feeds and YouTube channels
2. Score: Rate inbox items against interest profile, generate rich notes
3. Podcast: Generate audio episodes from top-scored content
4. Digest: Fetch → score → podcast in one command

## Rules

1. **NEVER modify files in `sources/`** — they are immutable raw inputs
2. Read `index.md` to orient before any operation
3. Read the tail of `log.md` for recent session context
4. Add frontmatter to every new note
5. Cross-link with `[[wikilinks]]`
6. Before creating a wiki page, check if a similar one exists
7. After every session: append summary to `log.md`
8. Before creating a note, check if it already exists in the vault
9. End each session: update `log.md` with what was done
10. **End-of-session memory capture**: Save any non-obvious insights, decisions, or discovered context that would save tokens in future sessions. Store detailed content in **wiki pages** (so the user can read them in Obsidian) and keep `.claude/projects/.../memory/` files as lightweight pointers to those wiki pages.

## Reconstruction Order

If rebuilding a lost project from wiki notes:
1. `wiki/decisions/` → constraints & rules
2. `skills/` → relevant workflows
3. `wiki/processes/` → procedures
4. `wiki/projects/[name]` → specifics
5. `wiki/concepts/` → technical reference
