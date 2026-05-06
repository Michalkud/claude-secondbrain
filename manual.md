---
type: guide
created: 2026-04-06
tags: [manual, wiki, workflow]
status: active
---
# SecondBrain Manual

How to use your LLM Wiki — a three-layer knowledge system maintained by you and Claude together.

## The Big Idea

Traditional notes rot. You write them, forget to update them, they go stale, you stop trusting them.

This vault is different. It's built on Karpathy's LLM Wiki pattern: you capture raw material, Claude synthesizes it into a living knowledge base. Cross-references, summaries, and connections are pre-built and continuously maintained — not re-derived every time you ask a question.

**Your role**: Capture, curate, ask good questions, direct the analysis.
**Claude's role**: Synthesize, cross-reference, maintain consistency, do the tedious work.

## The Three Layers

### Layer 1: Sources (`sources/`)

**What**: Immutable raw documents — articles, iOS captures, PDFs, web clippings, brain dumps.
**Rule**: Nobody edits these after they're filed. They're the ground truth.

```
sources/
├── inspections/    # iOS UIInspectorExport captures
├── clippings/      # Web clips, articles
├── documents/      # PDFs, papers
└── raw/            # Everything else
```

Every source has frontmatter with `ingested: true/false` so Claude knows what's been processed.

### Layer 2: Wiki (`wiki/`)

**What**: Claude's knowledge base. Summaries, project docs, entity pages, decisions, procedures.
**Rule**: Claude owns these files. They're generated from sources and continuously updated.

```
wiki/
├── projects/       # Project documentation (goals, architecture, algorithms, setup, decisions)
├── entities/       # People, companies, organizations
├── concepts/       # Technologies, methodologies, domain knowledge
├── decisions/      # Business + technical decisions with rationale
└── processes/      # Step-by-step procedures
```

### Layer 3: Schema (root files + `skills/`)

**What**: The rules that govern the wiki — structure, conventions, workflows.
**Key files**:
- `CLAUDE.md` — The "constitution". Defines architecture, conventions, operations, rules.
- `index.md` — Catalog of every wiki page. Claude's table of contents.
- `log.md` — Chronological record of everything Claude has done.
- `skills/` — Reusable workflow definitions for Claude.

## Your Spaces (Outside the 3 Layers)

- **`inbox/`** — Drop anything here. Temporary staging. Claude processes it.
- **`journal/`** — Your daily notes. Yours alone. Use the daily-note template.
- **`_templates/`** — Obsidian note templates. Used by both you and Claude.

---

## How To Do Things

### Add a new source

**Option A: Web Clipper** (for articles)
1. Use Obsidian Web Clipper browser extension
2. Clip saves to `inbox/`
3. Ask Claude to process inbox

**Option B: iOS Capture** (for app inspections)
1. Use UIInspectorExport in your app
2. Export to Obsidian via REST API
3. Captures land in `inbox/`
4. Ask Claude to process inbox

**Option C: Manual**
1. Create a note in `inbox/` or directly in `sources/`
2. If in sources, use the `source` template (Cmd+T in Obsidian)
3. Ask Claude to ingest it

### Process your inbox

Say: *"Process my inbox"* or use the `/process-inbox` command.

Claude will:
1. Read every note in `inbox/`
2. Show you a classification table (source → archive, tasks → append, junk → delete)
3. Wait for your confirmation
4. Execute: move sources, update wiki pages, clean up inbox
5. Log everything

### Ask a question

Just ask Claude anything about your projects, tech stack, decisions, etc.

Claude will:
1. Search `index.md` for relevant wiki pages
2. Read and synthesize an answer
3. Cite wiki pages with `[[wikilinks]]`
4. Optionally create a new wiki page if the answer is substantial

### Run a health check

Say: *"Lint the wiki"* or *"Run a health check"*.

Claude will:
1. Check index.md vs. actual files
2. Find unprocessed sources
3. Identify orphan pages and missing links
4. Flag contradictions or stale info
5. Auto-fix safe issues (missing index entries, obvious links)
6. Report everything else for your decision

### Document a new project

Say: *"Document [project name] to the wiki"* and provide the repo path.

Claude will crawl the codebase and create 5-6 wiki pages covering:
- Overview + how to run
- Architecture + data flow
- Key algorithms with code
- Setup + dependencies
- Decisions + gotchas

---

## Understanding the Key Files

### `index.md` — The Table of Contents

Lists every wiki page with a one-line summary, organized by category. Updated by Claude after every ingest. This is how Claude (and you) navigate the wiki.

### `log.md` — The Activity Log

Chronological, append-only record of every operation: ingests, queries, lint runs, restructures. Read the bottom for recent context. This replaces the old `_ai-context/memory.md`.

### `CLAUDE.md` — The Schema

The "constitution" of the vault. Defines the three-layer architecture, folder map, conventions, wiki page types, core operations (ingest/query/lint), and rules. Claude reads this at the start of every session.

---

## Useful Dataview Queries

Paste these into any note to create live tables:

**Unprocessed sources:**
```dataview
TABLE source-type, created
FROM "sources"
WHERE ingested = false
SORT created DESC
```

**All wiki pages by type:**
```dataview
TABLE type, status, created
FROM "wiki"
SORT type, file.name
```

**Recent project pages:**
```dataview
TABLE status, tags
FROM "wiki/projects"
SORT created DESC
```

**All entities:**
```dataview
TABLE entity-type, status
FROM "wiki/entities"
SORT file.name
```

---

## Tips

- **Graph view**: Use Obsidian's graph view to see connections between wiki pages. Clusters = well-linked topics. Isolated nodes = potential orphans.
- **Search**: Obsidian's search (Cmd+Shift+F) works across all layers. Use it when you want to find something fast.
- **Tags**: Browse by tag in the tag pane. Tags are lowercase-hyphenated.
- **Templates**: Press Cmd+T to insert a template when creating new notes manually.
- **Git**: The vault auto-commits via obsidian-git plugin. Check git log for history.
- **Local REST API**: With the [Obsidian Local REST API plugin](https://github.com/coddingtonbear/obsidian-local-rest-api), the vault can expose a local HTTP API (port 27125) for external tools to read/write notes.

---

## Folder Reference

| Folder | Purpose | Who Manages |
|--------|---------|-------------|
| `inbox/` | Temporary staging for new captures | You add, Claude processes |
| `sources/inspections/` | iOS UIInspectorExport captures | You add (immutable) |
| `sources/clippings/` | Web clips, articles | You add (immutable) |
| `sources/documents/` | PDFs, papers | You add (immutable) |
| `sources/raw/` | Unsorted captures | You add (immutable) |
| `wiki/projects/` | Project documentation | Claude |
| `wiki/entities/` | People, companies, orgs | Claude |
| `wiki/concepts/` | Technologies, methodologies | Claude |
| `wiki/decisions/` | Decisions with rationale | Claude |
| `wiki/processes/` | Step-by-step procedures | Claude |
| `skills/` | Claude workflow definitions | Co-owned |
| `journal/` | Daily notes | You |
| `_templates/` | Note templates | Co-owned |
| `_attachments/` | Binary files (images, audio) | Auto-managed |
