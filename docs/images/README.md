# Screenshots — capture guide

The four images referenced from the main `README.md` aren't auto-generated; capture them yourself once the repo is set up.

## 1. `graph-view.png` — Obsidian graph

1. Open this repo as an Obsidian vault (`File → Open vault → choose this folder`)
2. Open command palette → "Graph view: Open graph view"
3. Settings cog (top-right of the graph) → Display:
   - Text fade threshold: 0.6
   - Node size: 4–6
   - Link thickness: 2
4. Filter → exclude `attachments` and `_templates`
5. Force settings: turn up "Repel force" slightly so nodes spread out
6. Window → resize to ~1600×900
7. Cmd+Shift+4 (macOS) or your screenshot tool → drag over the canvas
8. Save as `docs/images/graph-view.png`

The fictional Acme Robotics pages will appear as a connected cluster of 7 nodes — projects/entities/concepts/decisions/processes all linking to each other.

## 2. `folder-tree.png` — annotated tree

Either:
- **Code block (no image needed).** The `README.md` already has a textual tree. Skip this image entirely.
- **Styled screenshot.** Run `tree -L 3 -I 'node_modules|.next|.git|*.lock'` in [Carbon](https://carbon.now.sh) or [Ray.so] for a syntax-highlighted PNG. Save as `docs/images/folder-tree.png`.

## 3. `claude-ingest.png` — `/ingest` in action

1. Open Terminal in this repo, run `claude`
2. Drop a sample text file in `inbox/` — e.g. `inbox/test-article.md` with a few paragraphs about ROS 2
3. Type: `/ingest`
4. Let Claude classify and write — capture the output frame showing the classification table + wiki page diff
5. Cmd+Shift+4 in macOS → drag → save as `docs/images/claude-ingest.png`

## 4. `claude-query.png` — `/query` in action

1. In the same Claude Code session, ask: *"What do we know about Acme's robot arm?"*
2. Capture Claude reading `index.md`, fetching the project page + its links, and synthesizing
3. Save as `docs/images/claude-query.png`

## Sizing

Aim for ~1600px wide PNGs. GitHub will scale them down for retina; high source resolution reads better in the README.
