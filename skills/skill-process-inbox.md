---
type: skill
created: 2026-04-04
tags: [workflow, inbox, automation]
status: active
---
# Skill: Process Inbox

## Trigger
"Process my inbox", "triage inbox", "clean up inbox", or any request to sort/organize unsorted notes.

## Purpose
Read every note in `inbox/`, classify it, and route it into the three-layer system. Goal: inbox zero.

**This skill handles classification and routing. For full source processing, hand off to `skills/skill-ingest.md`.**

## Before You Start
1. Read `CLAUDE.md` for vault schema and conventions.
2. Read `index.md` to understand existing wiki content.
3. Read the tail of `log.md` for recent context.
4. List all files in `inbox/`.

## Step 1: Read All Inbox Notes

For each file in `inbox/`:
- Read its content
- Note whether it has proper frontmatter

## Step 2: Classify Each Note

For each note, determine what it is:

| If the note is... | Action | Destination |
|---|---|---|
| A raw capture (inspection, screenshot, clipping) | ARCHIVE as source | `sources/inspections/`, `sources/clippings/`, or `sources/raw/` |
| An article or reference material | ARCHIVE as source | `sources/clippings/` or `sources/documents/` |
| A task list for an existing project | APPEND to wiki page | `wiki/projects/[project].md` |
| Tasks that form a new project | CREATE wiki page | `wiki/projects/` |
| A question or request | ANSWER via query | (no file movement) |
| A brain dump with multiple topics | SPLIT | Route each piece separately |
| No longer relevant | DELETE | — |

## Step 3: Propose Actions to User

Present a summary table BEFORE making any changes:

```
| Inbox Note | Action | Destination | New Filename |
|---|---|---|---|
| raw-capture.md | ARCHIVE | sources/inspections/ | 2026-04-05-inspection.md |
| task-list.md | APPEND | wiki/projects/movement-analysis.md | — |
| old-stuff.md | DELETE | — | — |
```

Wait for user confirmation. User may override any classification.

## Step 4: Execute

### ARCHIVE (move to sources/)
1. Move to the appropriate `sources/` subfolder
2. Rename to `lowercase-kebab-case.md`
3. Add/fix frontmatter (use `source` template)
4. Set `ingested: false` in frontmatter
5. Delete the original from `inbox/`
6. **Then run the Ingest skill** on the new source

### APPEND (tasks → existing wiki page)
1. Read the target wiki page
2. Append the relevant content under the appropriate heading
3. Add `[[wikilinks]]` to related pages
4. Delete the original from `inbox/`

### CREATE (new wiki page)
1. Create the page in the appropriate `wiki/` subfolder
2. Use proper frontmatter and structure
3. Add `[[wikilinks]]` to related pages
4. Update `index.md`
5. Delete the original from `inbox/`

### SPLIT
1. For each piece, follow the appropriate action above
2. Delete the original from `inbox/`

### DELETE
1. Confirm with user
2. Delete from `inbox/`

## Step 5: Update Log

Append to `log.md`:
```
### Inbox processing
- Processed: X notes from inbox
- Archived to sources: [list]
- Created wiki pages: [list with [[wikilinks]]]
- Appended to: [list of modified wiki pages]
- Deleted: [list]
- Inbox status: empty / X notes remaining
```

## Rules
- NEVER move a note without user confirmation
- NEVER delete without confirmation
- Always add frontmatter if missing
- Always clean up raw brain-dumps into structured notes
- Prefer appending to existing wiki pages over creating near-duplicates
- Check `index.md` for existing pages before creating new ones
- Tags: `lowercase-hyphenated`
- File names: `lowercase-kebab-case.md`, globally unique
