export interface InboxItem {
  title: string;
  published: string;
  source: string;
  sourceUrl: string;
  feedUrl: string;
  guid: string;
  contentType: "article" | "video" | "short";
  body: string;
  // Video-specific
  duration?: number;
  channelName?: string;
  channelId?: string;
  videoId?: string;
  thumbnailUrl?: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function toFilename(item: InboxItem): string {
  const date = item.published.slice(0, 10);
  const slug = slugify(item.title);
  return `${date}-${slug}.md`;
}

export function toMarkdown(item: InboxItem): string {
  const date = new Date().toISOString().slice(0, 10);
  const lines: string[] = [];

  lines.push("---");
  lines.push(`type: brainfeed-inbox`);
  lines.push(`created: ${date}`);
  lines.push(`published: ${item.published.slice(0, 10)}`);
  lines.push(`source: "${item.source}"`);
  lines.push(`source-url: "${item.sourceUrl}"`);
  lines.push(`feed-url: "${item.feedUrl}"`);
  lines.push(`guid: "${item.guid}"`);
  lines.push(`content-type: ${item.contentType}`);

  if (item.videoId) lines.push(`video-id: "${item.videoId}"`);
  if (item.channelName) lines.push(`channel: "${item.channelName}"`);
  if (item.channelId) lines.push(`channel-id: "${item.channelId}"`);
  if (item.duration != null) lines.push(`duration: ${item.duration}`);
  if (item.thumbnailUrl) lines.push(`thumbnail: "${item.thumbnailUrl}"`);

  lines.push(`status: pending`);
  lines.push("---");
  lines.push("");
  lines.push(`# ${item.title}`);
  lines.push("");
  lines.push(item.body);

  return lines.join("\n");
}
