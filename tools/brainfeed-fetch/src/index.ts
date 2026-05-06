#!/usr/bin/env node

import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseSources } from "./config.js";
import { buildKnownIds } from "./dedup.js";
import { fetchRssFeed } from "./rss.js";
import { fetchYouTubeChannel } from "./youtube.js";
import { scrapeWebPage } from "./scrape.js";
import { searchForContent } from "./search.js";
import { toFilename, toMarkdown, type InboxItem } from "./markdown.js";

interface Args {
  vault: string;
  sources: string;
}

function parseArgs(): Args {
  const args = process.argv.slice(2);
  let vault = "";
  let sources = "";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--vault" && args[i + 1]) vault = args[++i];
    else if (args[i] === "--sources" && args[i + 1]) sources = args[++i];
    else if (args[i] === "--help") {
      console.log("Usage: brainfeed-fetch --vault <path> --sources <relative-path>");
      console.log("");
      console.log("Options:");
      console.log("  --vault     Path to the Obsidian vault root");
      console.log("  --sources   Path to sources.md relative to vault");
      console.log("");
      console.log("Source types supported:");
      console.log("  RSS Feeds       — Standard RSS/Atom XML feeds");
      console.log("  YouTube         — Channel videos via yt-dlp");
      console.log("  Web Pages       — HTML scraping with link pattern matching");
      console.log("  Search Queries  — Google News RSS + DuckDuckGo fallback");
      process.exit(0);
    }
  }

  if (!vault || !sources) {
    console.error("Error: --vault and --sources are required");
    process.exit(2);
  }

  return { vault: path.resolve(vault), sources };
}

function updateLastFetched(sourcesPath: string): void {
  const now = new Date().toISOString().slice(0, 16);
  let content = readFileSync(sourcesPath, "utf-8");
  // Replace "never" and old timestamps in the Last Fetched column
  content = content.replace(/\| (never|\d{4}-\d{2}-\d{2}T\d{2}:\d{2}) \|$/gm, `| ${now} |`);
  writeFileSync(sourcesPath, content, "utf-8");
}

async function main() {
  const args = parseArgs();
  const sourcesPath = path.join(args.vault, args.sources);
  const inboxPath = path.join(args.vault, "brainfeed", "inbox");

  // Ensure inbox directory exists
  mkdirSync(inboxPath, { recursive: true });

  // Parse config
  const config = parseSources(sourcesPath);
  const knownIds = buildKnownIds(args.vault);

  const results = {
    articles: 0,
    videos: 0,
    shorts: 0,
    scraped: 0,
    searched: 0,
    errors: [] as string[],
  };

  // Fetch RSS feeds
  const activeFeeds = config.rssFeeds.filter((f) => f.active);
  for (const feed of activeFeeds) {
    process.stderr.write(`Fetching RSS: ${feed.name}...\n`);
    const { items, error } = await fetchRssFeed(feed, config.maxItemsPerSource, knownIds);

    if (error) {
      results.errors.push(error);
      process.stderr.write(`  Error: ${error}\n`);
    }

    for (const item of items) {
      writeItem(inboxPath, item);
      results.articles++;
    }

    process.stderr.write(`  Got ${items.length} new items\n`);
  }

  // Fetch YouTube channels
  const activeChannels = config.youtubeChannels.filter((c) => c.active);
  for (const channel of activeChannels) {
    process.stderr.write(`Fetching YouTube: ${channel.name}...\n`);
    const { items, error } = await fetchYouTubeChannel(
      channel,
      config.maxItemsPerSource,
      knownIds
    );

    if (error) {
      results.errors.push(error);
      process.stderr.write(`  Error: ${error}\n`);
    }

    for (const item of items) {
      writeItem(inboxPath, item);
      if (item.contentType === "short") results.shorts++;
      else results.videos++;
    }

    process.stderr.write(`  Got ${items.length} new items\n`);
  }

  // Scrape web pages
  const activePages = config.webPages.filter((p) => p.active);
  for (const page of activePages) {
    process.stderr.write(`Scraping: ${page.name}...\n`);
    const { items, error } = await scrapeWebPage(page, config.maxItemsPerSource, knownIds);

    if (error) {
      results.errors.push(error);
      process.stderr.write(`  Error: ${error}\n`);
    }

    for (const item of items) {
      writeItem(inboxPath, item);
      results.scraped++;
    }

    process.stderr.write(`  Got ${items.length} new items\n`);
  }

  // Search queries
  const activeQueries = config.searchQueries.filter((q) => q.active);
  for (const query of activeQueries) {
    process.stderr.write(`Searching: "${query.query}"...\n`);
    const { items, error } = await searchForContent(query, knownIds);

    if (error) {
      results.errors.push(error);
      process.stderr.write(`  Error: ${error}\n`);
    }

    for (const item of items) {
      writeItem(inboxPath, item);
      results.searched++;
    }

    process.stderr.write(`  Got ${items.length} new items\n`);
  }

  // Update last_fetched timestamps
  updateLastFetched(sourcesPath);

  // Output summary as JSON
  console.log(JSON.stringify(results, null, 2));

  // Exit code: 0 = success, 1 = partial failure
  const hasErrors = results.errors.length > 0;
  const total = results.articles + results.videos + results.shorts + results.scraped + results.searched;
  process.exit(hasErrors && total === 0 ? 2 : hasErrors ? 1 : 0);
}

function writeItem(inboxPath: string, item: InboxItem): void {
  const filename = toFilename(item);
  const filepath = path.join(inboxPath, filename);
  const content = toMarkdown(item);
  writeFileSync(filepath, content, "utf-8");
}

main();
