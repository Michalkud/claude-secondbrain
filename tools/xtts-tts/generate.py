#!/usr/bin/env python3
"""XTTS-v2 podcast/audiobook generator CLI.

Reads numbered text segment files, synthesizes each with XTTS-v2 voice cloning,
and outputs WAV files + concat manifest for FFmpeg assembly.

Usage:
    python3 generate.py \
        --segments-dir /tmp/segments/ \
        --voice voice_refs/your-voice.wav \
        --language cs \
        --output-dir /tmp/audio/ \
        --device mps \
        --progress-file /tmp/progress.json
"""

import argparse
import json
import os
import re
import sys
import time
from pathlib import Path


def parse_args():
    p = argparse.ArgumentParser(description="XTTS-v2 TTS generator")
    p.add_argument("--segments-dir", required=True, help="Directory with seg-NNN.txt files")
    p.add_argument("--voice", required=True, help="Path to primary speaker WAV reference")
    p.add_argument("--voice-b", default=None, help="Optional second voice WAV (for conversation mode)")
    p.add_argument("--language", default="cs", help="XTTS-v2 language code (default: cs)")
    p.add_argument("--output-dir", required=True, help="Directory for output WAV files")
    p.add_argument("--device", default="mps", choices=["mps", "cpu", "cuda"], help="PyTorch device")
    p.add_argument("--max-chars", type=int, default=350, help="Max chars per synthesis chunk")
    p.add_argument("--progress-file", default=None, help="JSON file for progress reporting (SSE)")
    return p.parse_args()


def find_segments(segments_dir: str) -> list[dict]:
    """Find and sort segment text files.

    Supports:
        seg-001.txt         (single voice)
        seg-001-A.txt       (voice A)
        seg-001-B.txt       (voice B)
    """
    pattern = re.compile(r'^seg-(\d+)(?:-([AB]))?\.txt$')
    segments = []

    for fname in sorted(os.listdir(segments_dir)):
        m = pattern.match(fname)
        if m:
            segments.append({
                "index": int(m.group(1)),
                "voice": m.group(2) or "A",  # default to A for single-voice
                "filename": fname,
                "path": os.path.join(segments_dir, fname),
            })

    segments.sort(key=lambda s: (s["index"], s["voice"]))
    return segments


def write_progress(path: str | None, data: dict):
    """Write progress JSON atomically."""
    if not path:
        return
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(data, f)
    os.replace(tmp, path)


def main():
    args = parse_args()

    # Validate inputs
    if not os.path.isdir(args.segments_dir):
        print(f"ERROR: Segments directory not found: {args.segments_dir}", file=sys.stderr)
        sys.exit(1)

    if not os.path.isfile(args.voice):
        print(f"ERROR: Voice reference not found: {args.voice}", file=sys.stderr)
        sys.exit(1)

    if args.voice_b and not os.path.isfile(args.voice_b):
        print(f"ERROR: Voice B reference not found: {args.voice_b}", file=sys.stderr)
        sys.exit(1)

    os.makedirs(args.output_dir, exist_ok=True)

    # Find segments
    segments = find_segments(args.segments_dir)
    if not segments:
        print(f"ERROR: No seg-NNN.txt files found in {args.segments_dir}", file=sys.stderr)
        sys.exit(1)

    total = len(segments)
    print(f"[gen] Found {total} segments in {args.segments_dir}")
    print(f"[gen] Voice A: {args.voice}")
    if args.voice_b:
        print(f"[gen] Voice B: {args.voice_b}")
    print(f"[gen] Language: {args.language}, Device: {args.device}")
    print(f"[gen] Output: {args.output_dir}")
    print()

    # Initialize progress
    write_progress(args.progress_file, {
        "status": "loading",
        "current": 0,
        "total": total,
        "percent": 0,
        "current_file": "",
        "elapsed_seconds": 0,
        "eta_seconds": 0,
        "errors": [],
    })

    # Load model
    from synthesizer import XTTSSynthesizer
    synth = XTTSSynthesizer(device=args.device)

    # Voice mapping
    voices = {
        "A": args.voice,
        "B": args.voice_b or args.voice,  # fallback to voice A if no B provided
    }

    start_time = time.time()
    errors = []
    output_files = []

    for i, seg in enumerate(segments):
        seg_start = time.time()
        elapsed = seg_start - start_time

        # Read segment text
        with open(seg["path"], "r", encoding="utf-8") as f:
            text = f.read().strip()

        if not text:
            print(f"[{i+1}/{total}] SKIP {seg['filename']} (empty)")
            continue

        # Determine output path
        out_name = f"seg-{seg['index']:03d}.wav"
        out_path = os.path.join(args.output_dir, out_name)
        voice_path = voices[seg["voice"]]

        print(f"[{i+1}/{total}] {seg['filename']} ({len(text)} chars, voice {seg['voice']})")

        # Update progress
        avg_per_seg = elapsed / max(i, 1)
        eta = avg_per_seg * (total - i)
        write_progress(args.progress_file, {
            "status": "running",
            "current": i,
            "total": total,
            "percent": round(i / total * 100, 1),
            "current_file": seg["filename"],
            "elapsed_seconds": round(elapsed),
            "eta_seconds": round(eta),
            "errors": errors,
        })

        try:
            synth.synthesize_segment(
                text=text,
                speaker_wav=voice_path,
                language=args.language,
                output_path=out_path,
                max_chars=args.max_chars,
            )
            output_files.append(out_path)
            seg_time = time.time() - seg_start
            print(f"         -> {out_name} ({seg_time:.1f}s)")
        except Exception as e:
            err_msg = f"{seg['filename']}: {e}"
            errors.append(err_msg)
            print(f"         -> ERROR: {e}", file=sys.stderr)

    # Write concat manifest for FFmpeg
    concat_path = os.path.join(args.output_dir, "concat.txt")
    with open(concat_path, "w") as f:
        for path in output_files:
            f.write(f"file '{path}'\n")

    total_time = time.time() - start_time

    # Final progress
    write_progress(args.progress_file, {
        "status": "error" if errors else "done",
        "current": total,
        "total": total,
        "percent": 100,
        "current_file": "",
        "elapsed_seconds": round(total_time),
        "eta_seconds": 0,
        "errors": errors,
    })

    print()
    print(f"[gen] Done! {len(output_files)}/{total} segments generated in {total_time:.0f}s")
    print(f"[gen] Concat manifest: {concat_path}")
    if errors:
        print(f"[gen] {len(errors)} errors occurred:")
        for e in errors:
            print(f"  - {e}")


if __name__ == "__main__":
    main()
