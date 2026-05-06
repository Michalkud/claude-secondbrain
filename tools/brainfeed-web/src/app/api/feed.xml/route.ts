import { NextResponse } from "next/server";
import { getEpisodes } from "@/lib/vault";

export async function GET() {
  const episodes = await getEpisodes();

  const items = episodes
    .map((ep) => {
      const fm = ep.frontmatter;
      const audioUrl = `http://localhost:3000/api/audio/${ep.slug}.mp3`;
      const durationStr = fm.duration
        ? `${Math.floor(fm.duration / 60)}:${(fm.duration % 60).toString().padStart(2, "0")}`
        : "";

      return `
    <item>
      <title>${escapeXml(fm.title)}</title>
      <description>${escapeXml(ep.excerpt)}</description>
      <pubDate>${new Date(fm.created).toUTCString()}</pubDate>
      <enclosure url="${audioUrl}" type="audio/mpeg" />
      <itunes:duration>${durationStr}</itunes:duration>
      <itunes:episode>${fm.episode}</itunes:episode>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"
  xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>BrainFeed</title>
    <description>Your personal AI newsroom</description>
    <language>en</language>
    <itunes:author>BrainFeed</itunes:author>
    <itunes:category text="Technology" />
    ${items}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
