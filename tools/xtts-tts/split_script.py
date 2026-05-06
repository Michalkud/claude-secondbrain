#!/usr/bin/env python3
"""Split a lecture script into numbered segment files for XTTS-v2.

Reads a markdown script file and splits on blank lines (paragraph boundaries).
Each paragraph becomes one segment file: seg-001.txt, seg-002.txt, etc.

Lines starting with # are treated as chapter markers and skipped (not synthesized).

Usage:
    python3 split_script.py script.md /tmp/brainfeed-ep-1-segments/
"""

import os
import re
import sys


def split_script(script_path: str, output_dir: str):
    with open(script_path, "r", encoding="utf-8") as f:
        text = f.read()

    # Remove YAML frontmatter if present
    text = re.sub(r'^---\n.*?\n---\n', '', text, flags=re.DOTALL)

    # Split on blank lines
    paragraphs = re.split(r'\n\s*\n', text.strip())

    os.makedirs(output_dir, exist_ok=True)

    seg_num = 0
    for para in paragraphs:
        para = para.strip()
        if not para:
            continue
        # Skip chapter headings and empty lines
        if para.startswith('#'):
            continue
        # Skip very short lines (artifacts)
        if len(para) < 20:
            continue

        seg_num += 1
        seg_path = os.path.join(output_dir, f"seg-{seg_num:03d}.txt")
        with open(seg_path, "w", encoding="utf-8") as f:
            f.write(para)

    print(f"[split] Created {seg_num} segments in {output_dir}")
    return seg_num


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(f"Usage: {sys.argv[0]} <script.md> <output-dir>")
        sys.exit(1)
    split_script(sys.argv[1], sys.argv[2])
