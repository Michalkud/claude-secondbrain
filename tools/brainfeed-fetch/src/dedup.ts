import { readFileSync } from "node:fs";
import { globSync } from "glob";
import path from "node:path";

/**
 * Build a set of known GUIDs/video IDs from existing brainfeed files.
 * Checks inbox/, inbox/archive/, articles/, and videos/ for duplicates.
 */
export function buildKnownIds(vaultPath: string): Set<string> {
  const known = new Set<string>();

  const patterns = [
    "brainfeed/inbox/*.md",
    "brainfeed/inbox/archive/*.md",
    "brainfeed/articles/*.md",
    "brainfeed/videos/*.md",
  ];

  for (const pattern of patterns) {
    const files = globSync(pattern, { cwd: vaultPath });
    for (const file of files) {
      const fullPath = path.join(vaultPath, file);
      try {
        const content = readFileSync(fullPath, "utf-8");
        // Extract guid from frontmatter
        const guidMatch = content.match(/^guid:\s*"?([^"\n]+)"?/m);
        if (guidMatch) known.add(guidMatch[1]);
        // Extract video-id from frontmatter
        const videoMatch = content.match(/^video-id:\s*"?([^"\n]+)"?/m);
        if (videoMatch) known.add(videoMatch[1]);
      } catch {
        // Skip unreadable files
      }
    }
  }

  return known;
}
