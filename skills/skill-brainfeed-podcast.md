---
type: skill
created: 2026-04-10
tags: [workflow, brainfeed, podcast]
status: active
---
# Skill: BrainFeed Podcast

## Trigger
`/brainfeed-podcast` or "generate podcast", "create episode", "make a podcast"

## Purpose
Generate a podcast episode from queued items. Write a conversational script, render audio via Edge TTS, combine with FFmpeg, and create an episode note with full transcript.

## Before You Start
1. Read `brainfeed/queue.md` — check there are queued items (minimum 3).
2. Read `brainfeed/schedule.md` — note style, voices, target_minutes.
3. Check `brainfeed/podcasts/episodes/` for existing episodes (determine next episode number).
4. If queue has fewer than 3 items, inform user and suggest running `/brainfeed-fetch` + `/brainfeed-score` first.

## Step 1: Select Items

1. Read all queued items from `brainfeed/queue.md`
2. Read the full note for each queued item
3. Select top N items by score (enough for target episode length, ~2000 words per 15 minutes)
4. Group related items for natural topic transitions

## Step 2: Write Podcast Script

Generate script based on the `style` setting in `brainfeed/schedule.md`.

### Style: conversation (default)

**Host A** ("Alex") — analytical, explains the technical details, provides context
**Host B** ("Emma") — curious, asks follow-up questions, connects to practical implications

### Style: lecture

Single narrator — educational, authoritative but warm. Audiobook/lecture tone: clear explanations, rhetorical questions to engage the listener, chapter transitions with brief recaps. Each segment is one natural paragraph (3-6 sentences). Use chapter markers for longer episodes.

### Script Structure (conversation style)

```
[INTRO]
ALEX: Brief hook on today's theme (2 sentences)
EMMA: Excited reaction, teases what's coming

[TOPIC 1 — highest score item]
ALEX: What happened — the facts
EMMA: Why should I care? / What does this mean?
ALEX: Technical explanation, evidence
EMMA: Connection to listener's work/interests
(natural transition)

[TOPIC 2]
...

[WRAP-UP]
ALEX: Thread connecting today's stories
EMMA: One actionable takeaway
ALEX: Sign off
```

### Script Rules
- ~150 words per minute of audio
- Each host segment: 2-4 sentences (keep exchanges short and punchy)
- Use the listener's interests from `brainfeed/interests.md` to personalize connections
- Reference vault pages by name (not wikilinks — this is audio)
- Create bridges between topics where natural connections exist
- Tone: smart friends briefing you, not news anchors

### Save Script

Write the full script to a temporary file for reference. Then split into per-segment files:
- Each segment is one host's continuous speech (usually 2-4 sentences)
- Save as numbered files: `/tmp/brainfeed-ep-{N}-seg-{001}.txt`, etc.
- Track which voice each segment needs (Alex = Host A voice, Emma = Host B voice)

## Step 3: Render Audio

Read voice settings and `tts_engine` from `brainfeed/schedule.md`.

### Edge TTS Rendering (when tts_engine: edge-tts)

For each segment file:
```bash
edge-tts --voice "{voice}" --file "/tmp/brainfeed-ep-{N}-seg-{XXX}.txt" \
  --write-media "/tmp/brainfeed-ep-{N}-seg-{XXX}.mp3"
```

Voices (from schedule.md defaults):
- Host A (Alex): `en-US-AndrewNeural`
- Host B (Emma): `en-US-EmmaNeural`
- Solo style: `en-US-AndrewNeural`

### XTTS-v2 Rendering (when tts_engine: xtts-v2)

1. Create segments directory: `/tmp/brainfeed-ep-{N}-segments/`
2. Save each segment as numbered text file:
   - Conversation style: `seg-{001}-A.txt` (Host A), `seg-{002}-B.txt` (Host B)
   - Lecture style: `seg-{001}.txt` (single narrator)
3. Run XTTS-v2 tool:
   ```bash
   python3 tools/xtts-tts/generate.py \
     --segments-dir /tmp/brainfeed-ep-{N}-segments/ \
     --voice {xtts_voice from schedule.md} \
     --language {xtts_language from schedule.md} \
     --output-dir /tmp/brainfeed-ep-{N}-audio/ \
     --device {xtts_device from schedule.md} \
     --progress-file /tmp/brainfeed-tts-progress.json
   ```
4. The tool generates WAV segments in the output directory.
5. For long episodes (>30 min), run in background and report estimated completion time.

Note: XTTS-v2 generation for 1-2 hour episodes takes 2-4 hours on Apple Silicon.
If tts_engine is xtts-v2, always use `--progress-file` for web UI monitoring.

## Step 4: Combine Audio with FFmpeg

Create a concat file listing all segments:
```bash
# Write concat list
cat > /tmp/brainfeed-concat.txt << 'EOF'
file '/tmp/brainfeed-ep-N-seg-001.mp3'
file '/tmp/brainfeed-ep-N-seg-002.mp3'
...
EOF

# Concatenate + normalize
ffmpeg -f concat -safe 0 -i /tmp/brainfeed-concat.txt \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11" \
  -c:a libmp3lame -b:a 192k \
  -id3v2_version 3 \
  -metadata title="BrainFeed Episode {N} — {date}" \
  -metadata artist="BrainFeed" \
  -metadata album="BrainFeed Podcast" \
  "brainfeed/podcasts/audio/{date}-episode-{N}.mp3"
```

## Step 5: Save Script (permanent)

**Scripts are NEVER deleted.** Save the full script to `brainfeed/podcasts/scripts/{date}-episode-{N}.md`:

```yaml
---
type: brainfeed-script
created: YYYY-MM-DD
episode: N
title: "Episode title — theme"
style: lecture | conversation
language: cs | en
narrator: voice-id-1 | voice-id-2
word_count: [approximate]
tags: [brainfeed, podcast, script, topic1, topic2]
---
```

Body: the full script text — all chapters/sections, as continuous prose. This file is the permanent record of the spoken content.

## Step 6: Create Episode Note

Write `brainfeed/podcasts/episodes/{date}-episode-{N}.md`:

```yaml
---
type: brainfeed-episode
created: YYYY-MM-DD
episode: N
title: "Episode title — theme"
duration: [seconds from ffmpeg output]
style: lecture | conversation
language: cs | en
voices: [voice-id-1]
script: "[[brainfeed/podcasts/scripts/{date}-episode-{N}]]"
sources:
  - "[[brainfeed/generated/source-slug]]"
tags: [brainfeed, podcast, topic1, topic2]
status: published
---
```

Body:
```markdown
# Episode {N} — {title}

> [!info] Episode Info
> | | |
> |---|---|
> | Duration | MM:SS |
> | Style | Lecture / Conversation |
> | Language | cs / en |
> | Chapters | N |

## Show Notes

Brief paragraph summarizing the episode and its throughline.

## Chapters

1. **[Chapter title]** — [brief description]
2. **[Chapter title]** — [brief description]
...

## Sources

- [[source-link-1|Source title]]
- [[source-link-2|Source title]]

## Script

Full script: [[brainfeed/podcasts/scripts/{date}-episode-{N}|Read transcript]]

## Audio

![[brainfeed/podcasts/audio/{date}-episode-{N}.mp3]]
```

## Step 7: Update Queue

1. Remove consumed items from `brainfeed/queue.md`
2. Update the `## History` section:
   ```
   Last episode: [[brainfeed/podcasts/episodes/{date}-episode-{N}]]
   Items consumed: [count]
   ```
3. Update each source note's frontmatter: set `podcast-queued: false` and add `podcast-episode: N`

## Step 8: Clean Up Temp Files

**NEVER delete:**
- `brainfeed/podcasts/scripts/` — permanent transcript files
- `brainfeed/podcasts/audio/` — final MP3 files
- `brainfeed/podcasts/episodes/` — episode notes

**Do delete temp working files:**
```bash
# Edge TTS cleanup
rm -f /tmp/brainfeed-ep-{N}-seg-*.txt /tmp/brainfeed-ep-{N}-seg-*.mp3 /tmp/brainfeed-concat.txt
# XTTS-v2 cleanup (segments and audio temp dirs only — NOT the script)
rm -rf /tmp/brainfeed-ep-{N}-segments/ /tmp/brainfeed-ep-{N}-audio/ /tmp/brainfeed-tts-progress.json
```

## Step 9: Log

Append to `brainfeed/log.md`:
```
### Podcast: Episode {N} — [date] [time]
- Items used: [count]
- Style: [conversation/solo/briefing]
- Duration: MM:SS
- Audio: {filename}.mp3
- Generation time: [duration]
```

## Rules
- Minimum 3 items in queue to generate an episode (unless generating a custom topic episode)
- Keep segments under 5 sentences each for natural conversation flow (conversation style)
- Keep segments at 3-6 sentences per paragraph for lecture style
- Always normalize audio to -16 LUFS for consistent listening
- Clean up ALL temp files after generation
- If edge-tts fails, report the error — do not generate a partial episode
- If XTTS-v2 generation fails on MPS, retry with `--device cpu` before reporting error
- For XTTS-v2 episodes over 30 minutes, always run in background with `--progress-file`
