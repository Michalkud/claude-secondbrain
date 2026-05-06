import { readFileSync } from "node:fs";
import matter from "gray-matter";

export interface RssFeed {
  name: string;
  url: string;
  category: string;
  active: boolean;
  lastFetched: string;
}

export interface YouTubeChannel {
  name: string;
  channelId: string;
  category: string;
  active: boolean;
  lastFetched: string;
}

export interface WebPage {
  name: string;
  url: string;
  linkPattern: string;
  category: string;
  active: boolean;
  lastFetched: string;
}

export interface SearchQuery {
  query: string;
  category: string;
  maxResults: number;
  active: boolean;
  lastFetched: string;
}

export interface SourcesConfig {
  rssFeeds: RssFeed[];
  youtubeChannels: YouTubeChannel[];
  webPages: WebPage[];
  searchQueries: SearchQuery[];
  maxItemsPerSource: number;
}

function parseMarkdownTable(text: string, headerPattern: string): string[][] {
  const lines = text.split("\n");
  const headerIdx = lines.findIndex((l) => l.includes(headerPattern));
  if (headerIdx === -1) return [];

  const rows: string[][] = [];
  // Skip header line and separator line
  for (let i = headerIdx + 2; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.startsWith("|")) break;
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
    rows.push(cells);
  }
  return rows;
}

function findSection(content: string, heading: string): string {
  const idx = content.indexOf(heading);
  if (idx === -1) return "";
  // Find the next ## heading or end of content
  const nextSection = content.indexOf("\n## ", idx + heading.length);
  return nextSection === -1
    ? content.slice(idx)
    : content.slice(idx, nextSection);
}

export function parseSources(sourcesPath: string): SourcesConfig {
  const raw = readFileSync(sourcesPath, "utf-8");
  const { content } = matter(raw);

  // RSS Feeds
  const rssSection = findSection(content, "## RSS Feeds");
  const rssRows = parseMarkdownTable(rssSection, "| Name |");

  // YouTube Channels
  const ytSection = findSection(content, "## YouTube Channels");
  const ytRows = parseMarkdownTable(ytSection, "| Name |");

  // Web Pages
  const webSection = findSection(content, "## Web Pages");
  const webRows = parseMarkdownTable(webSection, "| Name |");

  // Search Queries
  const searchSection = findSection(content, "## Search Queries");
  const searchRows = parseMarkdownTable(searchSection, "| Query |");

  const rssFeeds: RssFeed[] = rssRows.map((row) => ({
    name: row[0],
    url: row[1],
    category: row[2],
    active: row[3] === "true",
    lastFetched: row[4] || "never",
  }));

  const youtubeChannels: YouTubeChannel[] = ytRows.map((row) => ({
    name: row[0],
    channelId: row[1],
    category: row[2],
    active: row[3] === "true",
    lastFetched: row[4] || "never",
  }));

  const webPages: WebPage[] = webRows.map((row) => ({
    name: row[0],
    url: row[1],
    linkPattern: row[2] || ".*",
    category: row[3],
    active: row[4] === "true",
    lastFetched: row[5] || "never",
  }));

  const searchQueries: SearchQuery[] = searchRows.map((row) => ({
    query: row[0],
    category: row[1],
    maxResults: parseInt(row[2], 10) || 5,
    active: row[3] === "true",
    lastFetched: row[4] || "never",
  }));

  // Parse max_items_per_source from Settings YAML block
  const settingsMatch = content.match(/max_items_per_source:\s*(\d+)/);
  const maxItemsPerSource = settingsMatch ? parseInt(settingsMatch[1], 10) : 10;

  return { rssFeeds, youtubeChannels, webPages, searchQueries, maxItemsPerSource };
}
