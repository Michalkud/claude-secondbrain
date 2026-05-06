# xtts-tts

Python wrapper around [XTTS-v2](https://github.com/coqui-ai/TTS) for generating podcast audio from BrainFeed scripts. Used by the [`brainfeed-podcast` skill](../../skills/skill-brainfeed-podcast.md).

## Install

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

XTTS-v2 model (~2 GB) downloads on first run.

## Add your voice

Drop one or more 6-30 second `.wav` files (mono, 22050 Hz, clean speech) into `voice_refs/`. Filename becomes the voice ID.

## Generate audio

```bash
python generate.py \
  --script /path/to/script.md \
  --voice voice-ref-name \
  --out /path/to/output.mp3
```

## Files

- `generate.py` — main entry point: reads a script, splits, synthesizes, concatenates, normalizes
- `chunker.py` — splits script into TTS-sized chunks at sentence boundaries
- `split_script.py` — parses BrainFeed script frontmatter + chapters
- `synthesizer.py` — XTTS-v2 wrapper
- `voice_refs/` — drop your voice samples here

## Dependencies

- `coqui-tts` (XTTS-v2)
- `ffmpeg` (system) — for concat + loudnorm
