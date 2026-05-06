import { execSync } from "node:child_process";
import { InboxItem } from "./markdown.js";
import type { YouTubeChannel } from "./config.js";

interface YtDlpEntry {
  id: string;
  title: string;
  description?: string;
  upload_date?: string;
  duration?: number;
  channel?: string;
  channel_id?: string;
  thumbnail?: string;
  url?: string;
  webpage_url?: string;
  original_url?: string;
}

function formatDate(yyyymmdd: string | undefined): string {
  if (!yyyymmdd || yyyymmdd.length !== 8) return new Date().toISOString();
  const y = yyyymmdd.slice(0, 4);
  const m = yyyymmdd.slice(4, 6);
  const d = yyyymmdd.slice(6, 8);
  return `${y}-${m}-${d}T00:00:00Z`;
}

export async function fetchYouTubeChannel(
  channel: YouTubeChannel,
  maxItems: number,
  knownIds: Set<string>
): Promise<{ items: InboxItem[]; error?: string }> {
  try {
    const channelUrl = `https://www.youtube.com/channel/${channel.channelId}/videos`;
    const cmd = `yt-dlp --dump-json --flat-playlist --playlist-end ${maxItems} --no-warnings "${channelUrl}" 2>/dev/null`;

    let output: string;
    try {
      output = execSync(cmd, {
        encoding: "utf-8",
        timeout: 30000,
        maxBuffer: 10 * 1024 * 1024,
      });
    } catch {
      return { items: [], error: `yt-dlp failed for ${channel.name}` };
    }

    const items: InboxItem[] = [];
    const lines = output.trim().split("\n").filter(Boolean);

    for (const line of lines) {
      let entry: YtDlpEntry;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }

      if (knownIds.has(entry.id)) continue;

      const duration = entry.duration || 0;
      const isShort = duration > 0 && duration <= 60;
      const videoUrl = entry.webpage_url || entry.url || `https://www.youtube.com/watch?v=${entry.id}`;

      const descriptionText = entry.description
        ? entry.description.length > 3000
          ? entry.description.slice(0, 3000) + "\n\n*(truncated)*"
          : entry.description
        : "*(no description available)*";

      items.push({
        title: entry.title || "Untitled",
        published: formatDate(entry.upload_date),
        source: channel.name,
        sourceUrl: videoUrl,
        feedUrl: channelUrl,
        guid: entry.id,
        contentType: isShort ? "short" : "video",
        body: descriptionText,
        duration,
        channelName: entry.channel || channel.name,
        channelId: entry.channel_id || channel.channelId,
        videoId: entry.id,
        thumbnailUrl: entry.thumbnail,
      });

      knownIds.add(entry.id);
    }

    return { items };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { items: [], error: `${channel.name}: ${msg}` };
  }
}
