# SecondBrain

> A self-maintaining LLM Wiki for [Claude Code](https://docs.claude.com/claude-code) — three layers, thirteen skills, four companion tools.

```mermaid
flowchart LR
  A["sources/<br/>raw, immutable"] -->|"/ingest"| B["wiki/<br/>synthesized, linked"]
  C["CLAUDE.md + skills/"] -.governs.-> B
  B -->|"/query"| D["answers"]
  B -->|"/lint"| E["health report"]

  classDef raw fill:#fef3c7,stroke:#92400e,color:#78350f
  classDef wiki fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
  classDef schema fill:#e9d5ff,stroke:#6b21a8,color:#4c1d95
  class A raw
  class B wiki
  class C schema
```

## Why

Notes rot. You write them, forget to update them, they go stale, you stop trusting them. So you re-derive the same context from scratch every time an LLM helps you with a project.

This vault flips the loop. Raw material goes in (`sources/`). Claude reads it, synthesizes it, cross-links it, and **maintains** it (`wiki/`). Cross-references are pre-built; summaries already exist when you ask. The wiki is a **persistent, compounding artifact** — every ingest makes the next answer faster.

The pattern is from [Andrej Karpathy's "LLM Wiki" idea](https://x.com/karpathy/status/1751425158020268510): treat documentation as the cache, not the query.

## The Three-Layer Model

| Layer | Folder | Owner | Mutability |
|-------|--------|-------|-----------|
| **Sources** | `sources/` | You add | Immutable — never edited after filing |
| **Wiki** | `wiki/` | Claude maintains | Continuously updated, cross-linked |
| **Schema** | `CLAUDE.md`, `skills/`, `index.md`, `log.md` | Co-owned | Defines structure & workflows |

## The Skill System

Skills are reusable workflow definitions that Claude reads on demand. Each skill is a markdown file with a trigger, prerequisites, ordered steps, and rules. Invoke them as slash commands (`/ingest`, `/query`, `/lint`) or by natural language.

| Skill | Trigger | What it does |
|-------|---------|--------------|
| [`ingest`](skills/skill-ingest.md) | `/ingest`, "ingest this" | Read source → classify → write/update wiki pages → update index → log |
| [`query`](skills/skill-query.md) | "what's our…", "how does X…" | Search index → fetch pages → synthesize → optionally write a new page |
| [`lint`](skills/skill-lint.md) | `/lint`, "health check" | Verify index ↔ files match, find orphans, flag stale claims, auto-fix safe issues |
| [`process-inbox`](skills/skill-process-inbox.md) | `/process-inbox` | Bulk classify + route everything in `inbox/` |
| [`document-project`](skills/skill-document-project.md) | "document this project" | Crawl a code repo, write 5–6 wiki pages covering arch, algos, decisions, gotchas |
| [`brainfeed-fetch`](skills/skill-brainfeed-fetch.md) | `/brainfeed-fetch` | Pull RSS + YouTube into `brainfeed/inbox/` |
| [`brainfeed-score`](skills/skill-brainfeed-score.md) | `/brainfeed-score` | Rate inbox items against your interest profile |
| [`brainfeed-generate`](skills/skill-brainfeed-generate.md) | `/brainfeed-generate <topic>` | Write a long-form article from vault content |
| [`brainfeed-podcast`](skills/skill-brainfeed-podcast.md) | `/brainfeed-podcast` | Build a podcast script from top-scored items |
| [`brainfeed-digest`](skills/skill-brainfeed-digest.md) | `/brainfeed-digest` | Fetch → score → podcast in one command |
| [`brainfeed-setup`](skills/skill-brainfeed-setup.md) | `/brainfeed-setup` | Bootstrap a feed list and interest profile |
| [`instagram-batch`](skills/skill-instagram-batch.md) | `/instagram-batch` | Generate a week of post drafts from vault content |
| [`instagram-post`](skills/skill-instagram-post.md) | `/instagram-post` | Single post draft from a specific source |

## How `/ingest` Works

```mermaid
flowchart TD
  Start([source dropped in inbox/]) --> Read[read file]
  Read --> Classify{classify}
  Classify -->|article| Move1[move to sources/clippings/]
  Classify -->|PDF / paper| Move2[move to sources/documents/]
  Classify -->|UI capture| Move3[move to sources/inspections/]
  Classify -->|brain dump| Move4[move to sources/raw/]
  Move1 & Move2 & Move3 & Move4 --> Touch{touches which<br/>wiki pages?}
  Touch --> Write[write/update<br/>wiki pages]
  Write --> Index[update index.md]
  Index --> Mark[mark source<br/>ingested: true]
  Mark --> Log[append to log.md]
  Log --> End([done])
```

A single ingest may touch 10-15 wiki pages — entity pages get new mentions, concept pages get refined, project pages get updated status. That's the whole point: synthesis happens **once**, at write time, not every query.

## How `/query` Works

```mermaid
flowchart TD
  Q([user asks a question]) --> Idx[read index.md]
  Idx --> Pick[pick relevant pages]
  Pick --> Read[read those pages]
  Read --> Synth[synthesize answer]
  Synth --> Cite[answer with wikilink citations]
  Cite --> Worth{substantial &<br/>reusable?}
  Worth -->|yes| New[write new wiki page]
  Worth -->|no| Done([respond])
  New --> Done
```

Answers cite wiki pages with `[[wikilinks]]`. If a question is broad enough that the answer itself is a useful artifact, Claude saves it as a new wiki page — so the next person asking the same thing gets it for free.

## How `/lint` Works

```mermaid
flowchart TD
  Start([trigger /lint]) --> Scan[scan all wiki/ files]
  Scan --> A{every wiki/ file<br/>in index?}
  A -->|no| Add[auto-fix: add to index]
  A -->|yes| B
  Add --> B{every index entry<br/>resolves to a file?}
  B -->|no| Flag1[flag broken link]
  B -->|yes| C
  Flag1 --> C{any sources<br/>still ingested: false?}
  C -->|yes| Flag2[flag unprocessed]
  C -->|no| D
  Flag2 --> D{stale claims?<br/>contradictions?}
  D --> Report[report findings + auto-fixes]
  Report --> Log[append lint report to log.md]
  Log --> End([done])
```

## Folder Structure

```
secondbrain/
├── CLAUDE.md           ← schema: architecture, conventions, rules
├── manual.md           ← end-user guide
├── index.md            ← table of contents for the wiki
├── log.md              ← append-only audit trail
├── skills/             ← 13 workflow definitions Claude reads on demand
├── _templates/         ← Obsidian note templates (project, entity, source, …)
├── sources/            ← LAYER 1 — immutable raw material
│   ├── inspections/    ← structured captures (UI exports, etc.)
│   ├── clippings/      ← web articles
│   ├── documents/      ← PDFs, papers
│   └── raw/            ← unsorted captures, brain dumps
├── wiki/               ← LAYER 2 — Claude's synthesized knowledge base
│   ├── projects/       ← project documentation
│   ├── entities/       ← people, companies, organizations
│   ├── concepts/       ← technologies, methodologies
│   ├── decisions/      ← decisions with rationale
│   ├── processes/      ← step-by-step procedures
│   └── self/           ← personal patterns, beliefs (optional)
├── inbox/              ← drop zone — process via /process-inbox
└── tools/              ← companion programs (see tools/README.md)
    ├── brainfeed-fetch/      Node CLI: RSS + YouTube → markdown
    ├── brainfeed-server/     tiny Express API
    ├── brainfeed-web/        Next.js dashboard
    ├── instagram-publisher/  Meta Graph API publisher
    └── xtts-tts/             XTTS-v2 voice-cloned TTS
```

## Companion Tools

The vault works on its own. The tools in `tools/` are **optional power-ups** wired to specific skills:

- **BrainFeed pipeline** (`brainfeed-fetch` + `-server` + `-web` + `xtts-tts`) — turns RSS feeds and YouTube channels into a personalized podcast you actually want to listen to. Skill triad: `/brainfeed-digest` → `/brainfeed-score` → `/brainfeed-podcast`.
- **Instagram Publisher** — wires the `/instagram-batch` skill to the Meta Graph API for one-command publishing of post drafts authored as markdown.

See [`tools/README.md`](tools/README.md) for install + run instructions.

## Get Started

### 1. Clone

```bash
git clone https://github.com/<your-username>/claude-secondbrain.git secondbrain
cd secondbrain
```

### 2. Install Claude Code

```bash
npm install -g @anthropic-ai/claude-code
```

### 3. (Optional) Install Obsidian

[Download Obsidian](https://obsidian.md/download) and open the vault folder. The `_templates/` and `[[wikilinks]]` work natively.

### 4. Customize the schema

Edit `CLAUDE.md` and replace the `## Context` section with a paragraph about you, your work, and your stack. Claude reads this at the start of every session.

### 5. Try it

```bash
cd secondbrain
claude
```

Ask Claude:
> "What's in this vault?"

It will read `CLAUDE.md` + `index.md` and walk you through the (fictional) Acme Robotics example. Then drop a real article into `inbox/` and run `/ingest`.

## Gallery

> Screenshots aren't included — capture them yourself once the repo is set up. Step-by-step instructions in [`docs/images/README.md`](docs/images/README.md).

- **`docs/images/graph-view.png`** — Obsidian graph view of the (fictional) Acme Robotics cluster
- **`docs/images/claude-ingest.png`** — `/ingest` running in Claude Code
- **`docs/images/claude-query.png`** — `/query` running in Claude Code

## Deeper reading

- [`docs/architecture.md`](docs/architecture.md) — design decisions, mutability invariant, skills-as-orchestration pattern
- [`manual.md`](manual.md) — end-user guide to the vault
- [`CLAUDE.md`](CLAUDE.md) — the schema Claude reads at every session start

## Inspiration

- [Andrej Karpathy on LLM Wikis](https://x.com/karpathy/status/1751425158020268510) — the seed idea
- [Anthropic's Claude Code](https://docs.claude.com/claude-code) — the runtime
- [Obsidian](https://obsidian.md) — the local-first markdown editor; vault opens natively
- [PARA method](https://fortelabs.com/blog/para/) — the previous-generation knowledge structure this replaces

## License

[MIT](LICENSE)
