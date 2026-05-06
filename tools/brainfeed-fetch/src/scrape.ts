import { InboxItem } from "./markdown.js";
import type { WebPage } from "./config.js";

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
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

interface ExtractedLink {
  url: string;
  title: string;
}

function extractLinks(html: string, baseUrl: string, pattern: string): ExtractedLink[] {
  const links: ExtractedLink[] = [];
  const seen = new Set<string>();

  // Match <a> tags and extract href + text content
  const anchorRegex = /<a\s[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  const patternRegex = new RegExp(pattern);

  while ((match = anchorRegex.exec(html)) !== null) {
    let href = match[1];
    const text = stripHtml(match[2]).slice(0, 200);

    if (!href || !text || text.length < 5) continue;

    // Resolve relative URLs
    try {
      const resolved = new URL(href, baseUrl);
      href = resolved.href;
    } catch {
      continue;
    }

    // Apply URL pattern filter
    if (!patternRegex.test(href)) continue;

    // Skip non-article URLs
    if (href.includes("#") || href.endsWith(".pdf") || href.endsWith(".png") || href.endsWith(".jpg")) continue;

    if (seen.has(href)) continue;
    seen.add(href);

    links.push({ url: href, title: text });
  }

  return links;
}

async function fetchPageContent(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "BrainFeed/0.1 (local content aggregator)",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(10000),
      redirect: "follow",
    });
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

function extractArticleBody(html: string): string {
  // Try to find <article> or main content block
  const articleMatch =
    html.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
    html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
    html.match(/<div[^>]*class="[^"]*(?:content|post|entry|article)[^"]*"[^>]*>([\s\S]*?)<\/div>/i);

  const raw = articleMatch ? articleMatch[1] : html;

  // Strip to text, limit length
  const text = stripHtml(raw);
  return text.length > 5000 ? text.slice(0, 5000) + "\n\n*(truncated)*" : text;
}

function extractMetaDescription(html: string): string {
  const match =
    html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"[^>]*>/i) ||
    html.match(/<meta[^>]*property="og:description"[^>]*content="([^"]*)"[^>]*>/i);
  return match ? stripHtml(match[1]) : "";
}

function extractTitle(html: string): string {
  const ogMatch = html.match(/<meta[^>]*property="og:title"[^>]*content="([^"]*)"[^>]*>/i);
  if (ogMatch) return stripHtml(ogMatch[1]);
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) return stripHtml(titleMatch[1]);
  return "";
}

function extractDate(html: string): string {
  // Try common date meta tags
  const dateMatch =
    html.match(/<meta[^>]*property="article:published_time"[^>]*content="([^"]*)"[^>]*>/i) ||
    html.match(/<meta[^>]*name="date"[^>]*content="([^"]*)"[^>]*>/i) ||
    html.match(/<time[^>]*datetime="([^"]*)"[^>]*>/i);
  if (dateMatch) {
    try {
      const d = new Date(dateMatch[1]);
      if (!isNaN(d.getTime())) return d.toISOString();
    } catch { /* fall through */ }
  }
  return new Date().toISOString();
}

export async function scrapeWebPage(
  page: WebPage,
  maxItems: number,
  knownIds: Set<string>,
): Promise<{ items: InboxItem[]; error?: string }> {
  try {
    const html = await fetchPageContent(page.url);
    if (!html) {
      return { items: [], error: `Failed to fetch ${page.name}` };
    }

    const links = extractLinks(html, page.url, page.linkPattern);
    const items: InboxItem[] = [];

    for (const link of links) {
      if (items.length >= maxItems) break;
      if (knownIds.has(link.url)) continue;

      // Fetch individual article page
      const articleHtml = await fetchPageContent(link.url);
      if (!articleHtml) continue;

      const title = extractTitle(articleHtml) || link.title;
      const body = extractArticleBody(articleHtml);
      const description = extractMetaDescription(articleHtml);
      const published = extractDate(articleHtml);

      if (!body || body.length < 50) continue;

      items.push({
        title,
        published,
        source: page.name,
        sourceUrl: link.url,
        feedUrl: page.url,
        guid: link.url,
        contentType: "article",
        body: description ? `> ${description}\n\n${body}` : body,
      });

      knownIds.add(link.url);
    }

    return { items };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { items: [], error: `${page.name}: ${msg}` };
  }
}
