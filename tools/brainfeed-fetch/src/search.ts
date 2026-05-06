import { XMLParser } from "fast-xml-parser";
import { InboxItem } from "./markdown.js";
import type { SearchQuery } from "./config.js";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  htmlEntities: true,
  processEntities: false,
});

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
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

/**
 * Fetch recent content via Google News RSS search.
 * URL format: https://news.google.com/rss/search?q={query}&hl=en&gl=US&ceid=US:en
 * Returns standard RSS 2.0 XML — reuses existing XML parser.
 */
export async function searchGoogleNews(
  query: SearchQuery,
  knownIds: Set<string>,
): Promise<{ items: InboxItem[]; error?: string }> {
  try {
    const encodedQuery = encodeURIComponent(query.query);
    const url = `https://news.google.com/rss/search?q=${encodedQuery}&hl=en&gl=US&ceid=US:en`;

    const response = await fetch(url, {
      headers: {
        "User-Agent": "BrainFeed/0.1 (local content aggregator)",
        Accept: "application/rss+xml, application/xml, text/xml",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return { items: [], error: `Google News search failed (${response.status}) for: ${query.query}` };
    }

    const xml = await response.text();
    const parsed = parser.parse(xml);
    const rssItems = parsed?.rss?.channel?.item;
    if (!rssItems) {
      return { items: [] };
    }

    const entries = Array.isArray(rssItems) ? rssItems : [rssItems];
    const items: InboxItem[] = [];

    for (const entry of entries) {
      if (items.length >= query.maxResults) break;

      const title = typeof entry.title === "string" ? entry.title : entry.title?.["#text"] || "Untitled";
      const link = entry.link?.["@_href"] || entry.link || "";
      const guid = entry.guid?.["#text"] || entry.guid || link;
      const published = parseDate(entry.pubDate);
      const description = stripHtml(entry.description || "");
      // Google News wraps source name in the title as "Title - Source"
      const sourceMatch = title.match(/^(.+)\s-\s([^-]+)$/);
      const cleanTitle = sourceMatch ? sourceMatch[1].trim() : title;
      const originalSource = sourceMatch ? sourceMatch[2].trim() : "Google News";

      if (knownIds.has(guid) || knownIds.has(link)) continue;

      items.push({
        title: cleanTitle,
        published,
        source: `Search: ${query.query}`,
        sourceUrl: link,
        feedUrl: url,
        guid,
        contentType: "article",
        body: description || "*(no description available)*",
      });

      knownIds.add(guid);
      if (link) knownIds.add(link);
    }

    return { items };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { items: [], error: `Search "${query.query}": ${msg}` };
  }
}

/**
 * Fetch content via DuckDuckGo Lite HTML search as fallback.
 * Parses the simple HTML results page for links and snippets.
 */
export async function searchDuckDuckGo(
  query: SearchQuery,
  knownIds: Set<string>,
): Promise<{ items: InboxItem[]; error?: string }> {
  try {
    const encodedQuery = encodeURIComponent(query.query);
    const url = `https://lite.duckduckgo.com/lite/?q=${encodedQuery}`;

    const response = await fetch(url, {
      headers: {
        "User-Agent": "BrainFeed/0.1 (local content aggregator)",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return { items: [], error: `DuckDuckGo search failed (${response.status}) for: ${query.query}` };
    }

    const html = await response.text();
    const items: InboxItem[] = [];

    // DDG Lite has results in <a class="result-link"> tags followed by <td class="result-snippet">
    const resultRegex = /<a[^>]*class="result-link"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<td[^>]*class="result-snippet"[^>]*>([\s\S]*?)<\/td>/gi;
    let match: RegExpExecArray | null;

    while ((match = resultRegex.exec(html)) !== null && items.length < query.maxResults) {
      const link = match[1];
      const title = stripHtml(match[2]);
      const snippet = stripHtml(match[3]);

      if (!link || !title) continue;
      if (knownIds.has(link)) continue;

      items.push({
        title,
        published: new Date().toISOString(),
        source: `Search: ${query.query}`,
        sourceUrl: link,
        feedUrl: url,
        guid: link,
        contentType: "article",
        body: snippet || "*(no description available)*",
      });

      knownIds.add(link);
    }

    return { items };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { items: [], error: `DDG search "${query.query}": ${msg}` };
  }
}

/**
 * Run search using Google News RSS first, fall back to DuckDuckGo if it fails.
 */
export async function searchForContent(
  query: SearchQuery,
  knownIds: Set<string>,
): Promise<{ items: InboxItem[]; error?: string }> {
  const googleResult = await searchGoogleNews(query, knownIds);
  if (googleResult.items.length > 0) return googleResult;

  // Fallback to DuckDuckGo if Google News returned nothing
  if (googleResult.error || googleResult.items.length === 0) {
    const ddgResult = await searchDuckDuckGo(query, knownIds);
    return {
      items: ddgResult.items,
      error: ddgResult.error
        ? `Google News: ${googleResult.error || "no results"}, DDG: ${ddgResult.error}`
        : undefined,
    };
  }

  return googleResult;
}
