# brainfeed-fetch

CLI tool that fetches RSS feeds and YouTube channels into your vault as markdown notes. Used by the [`brainfeed-fetch` skill](../../skills/skill-brainfeed-fetch.md).

## Install

```bash
pnpm install
pnpm build
```

## Use

Configure feeds in your vault at `brainfeed/sources.md` (one feed URL per line, or YAML list — see the skill doc for the format), then:

```bash
node build/index.js \
  --vault /path/to/your/vault \
  --sources brainfeed/sources.md
```

## What it does

- Parses RSS / Atom feeds via `fast-xml-parser`
- Pulls YouTube channel metadata via `yt-dlp` (must be installed separately)
- Writes one markdown file per item to `brainfeed/inbox/` with full frontmatter
- Deduplicates against existing files in `brainfeed/inbox/`, `articles/`, `videos/`
- Outputs a JSON summary to stdout

## Development

```bash
pnpm dev   # tsx watch mode
```
