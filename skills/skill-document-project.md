# Skill: Document Project for Reconstruction

## Trigger
/document-project or "Document [project name] to Obsidian"

## Purpose
Crawl a project codebase and write structured notes into the wiki so the entire project can be rebuilt from those notes alone, without access to the original source code.

## Before You Start
1. Confirm the project repo path (e.g. `~/projects/movement-analysis/`)
2. Confirm the vault path (e.g. `~/SecondBrain/`)
3. Read `CLAUDE.md` for vault schema
4. Read `index.md` for existing wiki content

## Step 1: Create the Project Note

Create `wiki/projects/[project-name].md`:

```markdown
---
type: project
created: [today]
tags: [relevant-tags]
status: active
goal: "[one-line goal]"
---
# [Project Name]

## What This Is
[One paragraph: what the app does, who it's for, what problem it solves]

## How to Run
[Exact commands to install deps and start the app from a fresh clone]

## Tech Stack
[List every major dependency with version and WHY it was chosen]

## Environment Variables
[Every env var needed, what it's for, where to get the value — NO actual secrets]
```

## Step 2: Document the Architecture

Create `wiki/projects/[project-name]-architecture.md`:

```markdown
---
type: project
created: [today]
tags: [relevant-tags, architecture]
status: active
---
# [Project Name] — Architecture

## System Overview
[High-level flow description]

## Component Map
- **ComponentName** (`path/to/file.ts`) — does X, depends on Y, outputs Z

## Data Flow
[Step-by-step data movement through the system]

## File Structure
[Key files and directories]

## External Services / APIs
[Any external services, MCP servers, or APIs]
```

## Step 3: Document Key Algorithms

Create `wiki/projects/[project-name]-algorithms.md`:

For each significant piece of logic:
- What it does (plain language)
- Why this approach
- Core code with inline comments
- Inputs / Outputs

## Step 4: Document Configuration & Build

Create `wiki/projects/[project-name]-setup.md`:
- Full dependencies
- Build configuration with comments
- TypeScript config
- MCP integration
- Deployment setup

## Step 5: Document Decisions & Gotchas

Create `wiki/projects/[project-name]-decisions.md`:
- Key decisions with reasoning and alternatives
- Known issues and gotchas
- What's not built yet

## Step 6: Cross-Link Everything

Add `[[wikilinks]]` between all created notes:
- Project note links to architecture, algorithms, setup, decisions
- Link to relevant `wiki/decisions/` notes
- Link to relevant `wiki/concepts/` notes

## Step 7: Update Index and Log

1. Add all new pages to `index.md` under the project heading
2. Append to `log.md`:
   ```
   ### Ingest: Document [project-name] project
   - Created X wiki pages: [list with [[wikilinks]]]
   - Source: [project-name] codebase ([repo path])
   - Gaps flagged: [any missing info]
   ```

## Rules
- Write for someone who has ZERO access to the original code
- Include actual code snippets for anything non-trivial
- Always explain WHY, not just WHAT
- If you find undocumented decisions, flag them — don't guess
- Ask me to clarify anything ambiguous rather than assuming
- Don't paste entire files — extract the meaningful logic with context
- Use the vault's frontmatter conventions
