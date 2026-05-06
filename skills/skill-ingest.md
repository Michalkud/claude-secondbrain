---
type: skill
created: 2026-04-06
tags: [workflow, ingest, wiki]
status: active
---
# Skill: Ingest

## Trigger
"Ingest this", "process inbox", "add this source", or any request to process new material into the wiki.

## Purpose
Process new sources into the wiki. Read raw material, synthesize knowledge, create/update wiki pages, maintain the index and log.

## Before You Start
1. Read `CLAUDE.md` for vault schema and conventions.
2. Read `index.md` to understand existing wiki content.
3. Read the tail of `log.md` for recent context.

## Step 1: Identify Sources

Check these locations for unprocessed material:
- `inbox/` — unsorted captures dropped by the user
- `sources/` — files with frontmatter `ingested: false`

List all items found and their content.

## Step 2: Classify Each Item

For each item, determine:

| Content Type | Destination in sources/ | Example |
|-------------|------------------------|---------|
| iOS inspection capture | `sources/inspections/` | UIInspectorExport output |
| Web article, clipping | `sources/clippings/` | Obsidian Web Clipper output |
| PDF, paper, document | `sources/documents/` | Research paper, manual |
| Everything else | `sources/raw/` | Notes, brain dumps, misc |

### Items from inbox/
1. Move to the appropriate `sources/` subfolder
2. Rename to `lowercase-kebab-case.md`
3. Add/fix frontmatter using the `source` template:
   ```yaml
   type: source
   created: YYYY-MM-DD
   tags: []
   status: unprocessed
   source-type: article | paper | clipping | inspection | document
   source-url:
   ingested: false
   ```

### Exception: Tasks and questions
If an inbox item is just a task list or question (not a source to archive):
- Tasks for existing project → append directly to the wiki project page
- New project tasks → create new wiki project page
- Question → answer it (run Query workflow instead)
- Delete the inbox item after processing

## Step 3: Propose Actions to User

Present a summary table BEFORE making changes:

```
| Source | Action | Wiki Pages to Create/Update |
|--------|--------|-----------------------------|
| article-x.md | INGEST → sources/clippings/ | Create concept-y, update project-z |
| task-list.md | APPEND to [[project]] | Update movement-analysis.md |
| junk.md | DELETE | (none) |
```

Wait for user confirmation.

## Step 4: Process Each Source

For each confirmed source:

1. **Read the source thoroughly** — understand all key information
2. **Determine wiki impact** — which pages need creating or updating?
3. **Write/update wiki pages:**
   - New entity mentioned? Create page in `wiki/entities/`
   - New concept? Create page in `wiki/concepts/`
   - Project-related? Update relevant `wiki/projects/` page
   - Decision recorded? Create/update in `wiki/decisions/`
   - Procedure described? Create in `wiki/processes/`
4. **Add `[[wikilinks]]`** in both directions between related pages
5. **Mark source as processed**: set `ingested: true` in frontmatter

A single source may touch 10-15 wiki pages. This is expected and desirable.

## Step 5: Update Index

Add any new wiki pages to `index.md`:
- Place under the correct category heading
- Include a `[[wikilink]]` and one-line summary
- Update the page count and last-updated date at the bottom

## Step 6: Update Log

Append to `log.md`:
```
### Ingest: [brief description]
- Processed: [source filename]
- Created: [list of new wiki pages with [[wikilinks]]]
- Updated: [list of modified wiki pages]
- Deleted: [list of deleted inbox items]
```

## Rules
- **NEVER modify source files** after setting `ingested: true`
- Always add frontmatter if missing
- Prefer updating existing wiki pages over creating near-duplicates
- Check `index.md` for existing pages before creating new ones
- Every wiki page should be self-contained and understandable on its own
- Tags should be `lowercase-hyphenated`
- File names must be globally unique across the vault
