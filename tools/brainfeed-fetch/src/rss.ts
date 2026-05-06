import { XMLParser } from "fast-xml-parser";
import { InboxItem } from "./markdown.js";
import type { RssFeed } from "./config.js";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  htmlEntities: true,
  processEntities: false,
});

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function parseDate(dateStr: string | undefined): string {
  if (!dateStr) return new Date().toISOString();
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

interface FeedEntry {
  title: string;
  link: string;
  guid: string;
  published: string;
  description: string;
}

function parseRssEntries(xml: string): FeedEntry[] {
  const parsed = parser.parse(xml);
  const entries: FeedEntry[] = [];

  // RSS 2.0 format
  const rssItems = parsed?.rss?.channel?.item;
  if (rssItems) {
    const items = Array.isArray(rssItems) ? rssItems : [rssItems];
    for (const item of items) {
      entries.push({
        title: typeof item.title === "string" ? item.title : item.title?.["#text"] || "Untitled",
        link: item.link?.["@_href"] || item.link || "",
        guid: item.guid?.["#text"] || item.guid || item.link?.["@_href"] || item.link || "",
        published: parseDate(item.pubDate || item["dc:date"]),
        description: stripHtml(item.description || item["content:encoded"] || ""),
      });
    }
    return entries;
  }

  // Atom format
  const atomEntries = parsed?.feed?.entry;
  if (atomEntries) {
    const items = Array.isArray(atomEntries) ? atomEntries : [atomEntries];
    for (const item of items) {
      const link = Array.isArray(item.link)
        ? (item.link.find((l: Record<string, string>) => l["@_rel"] === "alternate") || item.link[0])
        : item.link;
      const href = link?.["@_href"] || link || "";
      entries.push({
        title: typeof item.title === "string" ? item.title : item.title?.["#text"] || "Untitled",
        link: href,
        guid: item.id || href,
        published: parseDate(item.published || item.updated),
        description: stripHtml(
          (typeof item.content === "string" ? item.content : item.content?.["#text"]) ||
          (typeof item.summary === "string" ? item.summary : item.summary?.["#text"]) ||
          ""
        ),
      });
    }
    return entries;
  }

  return entries;
}

export async function fetchRssFeed(
  feed: RssFeed,
  maxItems: number,
  knownIds: Set<string>
): Promise<{ items: InboxItem[]; error?: string }> {
  try {
    const response = await fetch(feed.url, {
      headers: {
        "User-Agent": "BrainFeed/0.1 (local content aggregator)",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return { items: [], error: `HTTP ${response.status} for ${feed.name}` };
    }

    const xml = await response.text();
    const entries = parseRssEntries(xml);
    const items: InboxItem[] = [];

    for (const entry of entries) {
      if (items.length >= maxItems) break;
      if (knownIds.has(entry.guid)) continue;

      // Truncate very long descriptions
      const body = entry.description.length > 5000
        ? entry.description.slice(0, 5000) + "\n\n*(truncated)*"
        : entry.description;

      items.push({
        title: entry.title,
        published: entry.published,
        source: feed.name,
        sourceUrl: entry.link,
        feedUrl: feed.url,
        guid: entry.guid,
        contentType: "article",
        body: body || "*(no description available)*",
      });

      knownIds.add(entry.guid);
    }

    return { items };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { items: [], error: `${feed.name}: ${msg}` };
  }
}
