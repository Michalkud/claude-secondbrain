# Architecture

A deeper look at *why* SecondBrain is structured the way it is, and how the pieces fit.

## The problem this solves

Most personal knowledge systems collapse under one of three failure modes:

1. **Notes rot.** You write them once, forget to update them, they go stale, you stop trusting them.
2. **Cross-references decay.** Manual `[[wikilinks]]` get dropped during edits; orphan pages multiply.
3. **LLM context is amnesic.** Every new chat starts from zero. You re-explain your stack, your projects, your priorities.

This vault treats those three failures as a single design problem: **maintenance must be cheap, and synthesis must persist.**

## Three layers, one invariant

The invariant is mutability:

| Layer | Mutability | Who writes |
|-------|------------|------------|
| `sources/` | **Immutable** after filing | You |
| `wiki/` | **Mutable**, continuously updated | Claude |
| `CLAUDE.md` + `skills/` | **Stable**, occasionally edited | Co-owned |

Once you accept that sources are immutable, two useful properties fall out:

- **You can always re-derive the wiki.** Lost a wiki page? Re-ingest the source. The schema (`CLAUDE.md` + `skills/`) tells Claude how.
- **Claude can rewrite wiki pages without permission.** They're synthesized artifacts, not your originals. Bad synthesis is fixable.

## The cache analogy

Karpathy's framing: **the wiki is the cache, the LLM is the query engine, your sources are the source of truth.**

Without the wiki, every question goes back to first principles — Claude reads sources, synthesizes, answers, forgets. With the wiki, common queries hit a hot path: pre-built summaries, pre-resolved cross-references.

Cache invalidation is what `/lint` is for: it scans the wiki for staleness against the sources.

## Skills as functions

A skill is a markdown file Claude reads on demand. It has the shape of a small program:

```
trigger:        when to run
prerequisites:  what to read first
steps:          ordered actions
rules:          invariants to respect
```

Skills compose. `/process-inbox` calls `/ingest` repeatedly. Domain extensions (see the [examples repo](https://github.com/<your-username>/claude-secondbrain-examples)) chain skills like `fetch → score → podcast`. The skill files in `skills/` are the "stdlib".

Why not bake them into `CLAUDE.md`? Two reasons:

1. **Token economy.** Loading 13 detailed workflows into every session would burn context. Skills are loaded only when triggered.
2. **Versioning.** Each skill has its own `created` date and changelog in `log.md`. Easier to evolve in isolation.

## Why Obsidian + Claude Code?

The vault is just a folder of markdown files. **Any** markdown editor opens it. **Any** LLM CLI can read it. The choice of Obsidian and Claude Code is operational, not architectural:

- **Obsidian** gives you graph view, instant search, plugin ecosystem (Templater, Dataview, obsidian-git). It treats `[[wikilinks]]` as first-class citizens.
- **Claude Code** has slash commands (perfect for skills), can edit files directly, and respects `CLAUDE.md` automatically.

Swap either out and the vault still works. The architecture is in the **structure**, not the tools.

## Failure modes and mitigations

| Failure | Mitigation |
|---------|-----------|
| Wiki page drifts from source | `/lint` flags stale claims; re-ingest source |
| Orphan pages accumulate | `/lint` finds pages not linked from `index.md` |
| Filename collisions across folders | Convention: globally unique kebab-case names |
| Source accidentally edited | Git history; `ingested` frontmatter mismatch on next lint |
| Context too large for one prompt | `index.md` lets Claude pick only relevant pages, not all of `wiki/` |
| New session has no memory | `log.md` tail + `CLAUDE.md` orient any fresh session in <10 KB |

## The skills-as-orchestration pattern

Notice the recurring shape across all skills:

1. **Read context** (`index.md`, `log.md`, the source itself)
2. **Plan** (classify, identify which wiki pages are touched)
3. **Mutate** (write/update wiki pages, move files)
4. **Record** (update `index.md`, append to `log.md`)

This is the same shape as a database transaction: read, decide, write, log. The vault is, fundamentally, **a hand-rolled CRDT for human knowledge** — every operation is recoverable from the log, every state is reachable from the sources.

## What this is not

- **Not a graph database.** It's flat markdown. Cross-references are textual `[[wikilinks]]`. No SPARQL.
- **Not a RAG system.** Synthesis is pre-computed and stored, not retrieved-then-generated at query time.
- **Not a substitute for engineering docs.** Code-level documentation belongs in the repo it documents. The wiki captures cross-cutting context: decisions, history, people, motivations.
- **Not turnkey.** Customize `CLAUDE.md`, define your own skill triggers, build your own `_templates/`. The framework is the stable part; the content is yours.
