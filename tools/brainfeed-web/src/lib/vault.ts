import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";
import type {
  Article,
  Video,
  Episode,
  FeedItem,
  GeneratedArticle,
  GeneratedArticleFrontmatter,
  GenerationJob,
  Note,
  VaultStats,
  Interest,
  ScheduleConfig,
} from "./types";

const VAULT_PATH = process.env.VAULT_PATH || process.cwd();
const BRAINFEED = path.join(VAULT_PATH, "brainfeed");

async function listMdFiles(dir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith(".md"))
      .map((e) => e.name)
      .sort()
      .reverse(); // newest first by filename convention (YYYY-MM-DD-slug)
  } catch {
    return [];
  }
}

function stringifyDates(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value instanceof Date) {
      result[key] = value.toISOString().split("T")[0];
    } else {
      result[key] = value;
    }
  }
  return result;
}

function parseNote<T>(filename: string, raw: string): Note<T> {
  const { data, content } = matter(raw);
  const slug = filename.replace(/\.md$/, "");
  const lines = content.trim().split("\n").filter(Boolean);
  const excerpt = lines.slice(0, 3).join(" ").slice(0, 200);
  return {
    slug,
    filename,
    frontmatter: stringifyDates(data) as T,
    content,
    excerpt,
  };
}

async function readNote<T>(dir: string, filename: string): Promise<Note<T>> {
  const raw = await fs.readFile(path.join(dir, filename), "utf-8");
  return parseNote<T>(filename, raw);
}

export async function getArticles(): Promise<Article[]> {
  const dir = path.join(BRAINFEED, "articles");
  const files = await listMdFiles(dir);
  const notes = await Promise.all(
    files.map((f) => readNote<Article["frontmatter"]>(dir, f))
  );
  return notes.sort((a, b) => (b.frontmatter.score ?? 0) - (a.frontmatter.score ?? 0));
}

export async function getArticle(slug: string): Promise<Article | null> {
  const dir = path.join(BRAINFEED, "articles");
  const filename = `${slug}.md`;
  try {
    return await readNote<Article["frontmatter"]>(dir, filename);
  } catch {
    return null;
  }
}

export async function getVideos(): Promise<Video[]> {
  const dir = path.join(BRAINFEED, "videos");
  const files = await listMdFiles(dir);
  const notes = await Promise.all(
    files.map((f) => readNote<Video["frontmatter"]>(dir, f))
  );
  return notes.sort((a, b) => (b.frontmatter.score ?? 0) - (a.frontmatter.score ?? 0));
}

export async function getVideo(slug: string): Promise<Video | null> {
  const dir = path.join(BRAINFEED, "videos");
  const filename = `${slug}.md`;
  try {
    return await readNote<Video["frontmatter"]>(dir, filename);
  } catch {
    return null;
  }
}

interface EngagementSignal {
  topic: string;
  generations: number;
  lastGenerated: string;
  boost: number;
}

async function readEngagement(): Promise<Map<string, EngagementSignal>> {
  const map = new Map<string, EngagementSignal>();
  try {
    const raw = await fs.readFile(
      path.join(BRAINFEED, "engagement.md"),
      "utf-8"
    );
    for (const line of raw.split("\n")) {
      const match = line.match(
        /^\|\s*(.+?)\s*\|\s*(\d+)\s*\|\s*([\d-]+)\s*\|\s*\+?(\d+)\s*\|/
      );
      if (match && match[1] !== "Topic") {
        const topic = match[1].trim();
        const generations = parseInt(match[2]);
        const lastGenerated = match[3].trim();
        let boost = parseInt(match[4]);

        // Decay: halve boost if last generated > 30 days ago
        const daysSince = Math.floor(
          (Date.now() - new Date(lastGenerated).getTime()) / 86400000
        );
        if (daysSince > 30) boost = Math.max(1, Math.floor(boost / 2));

        map.set(topic, { topic, generations, lastGenerated, boost });
      }
    }
  } catch {
    // no engagement file yet
  }
  return map;
}

function computeEngagementBoost(
  item: FeedItem,
  engagement: Map<string, EngagementSignal>
): number {
  if (engagement.size === 0) return 0;
  let maxBoost = 0;
  const topics: string[] = [
    ...(item.frontmatter["matched-interests"] ?? []),
    ...(item.frontmatter.topics ?? []),
  ];
  for (const topic of topics) {
    const signal = engagement.get(topic);
    if (signal && signal.boost > maxBoost) maxBoost = signal.boost;
  }
  return maxBoost;
}

export async function getFeedItems(): Promise<FeedItem[]> {
  const [articles, videos, engagement] = await Promise.all([
    getArticles(),
    getVideos(),
    readEngagement(),
  ]);
  const items: FeedItem[] = [
    ...articles.map((a) => ({ ...a, kind: "article" as const })),
    ...videos.map((v) => ({ ...v, kind: "video" as const })),
  ];
  return items.sort((a, b) => {
    const scoreA = (a.frontmatter.score ?? 0) + computeEngagementBoost(a, engagement);
    const scoreB = (b.frontmatter.score ?? 0) + computeEngagementBoost(b, engagement);
    return scoreB - scoreA;
  });
}

export async function getEpisodes(): Promise<Episode[]> {
  const dir = path.join(BRAINFEED, "podcasts", "episodes");
  const files = await listMdFiles(dir);
  const notes = await Promise.all(
    files.map((f) => readNote<Episode["frontmatter"]>(dir, f))
  );
  return notes.sort(
    (a, b) => (b.frontmatter.episode ?? 0) - (a.frontmatter.episode ?? 0)
  );
}

export async function getEpisode(slug: string): Promise<Episode | null> {
  const dir = path.join(BRAINFEED, "podcasts", "episodes");
  const filename = `${slug}.md`;
  try {
    return await readNote<Episode["frontmatter"]>(dir, filename);
  } catch {
    return null;
  }
}

export async function getAudioPath(filename: string): Promise<string | null> {
  const audioDir = path.join(BRAINFEED, "podcasts", "audio");
  const full = path.join(audioDir, filename);
  try {
    await fs.access(full);
    return full;
  } catch {
    return null;
  }
}

export async function getScript(slug: string): Promise<string | null> {
  const scriptsDir = path.join(BRAINFEED, "podcasts", "scripts");
  const filename = `${slug}.md`;
  try {
    const raw = await fs.readFile(path.join(scriptsDir, filename), "utf-8");
    const { content } = matter(raw);
    return content;
  } catch {
    return null;
  }
}

export async function getVaultStats(): Promise<VaultStats> {
  const [inbox, articles, videos, episodes] = await Promise.all([
    listMdFiles(path.join(BRAINFEED, "inbox")),
    listMdFiles(path.join(BRAINFEED, "articles")),
    listMdFiles(path.join(BRAINFEED, "videos")),
    listMdFiles(path.join(BRAINFEED, "podcasts", "episodes")),
  ]);

  let queue = 0;
  try {
    const raw = await fs.readFile(path.join(BRAINFEED, "queue.md"), "utf-8");
    const lines = raw.split("\n").filter((l) => l.trim().startsWith("- [["));
    queue = lines.length;
  } catch {
    // no queue file
  }

  return {
    inbox: inbox.length,
    queue,
    articles: articles.length,
    videos: videos.length,
    episodes: episodes.length,
  };
}

export async function getInterests(): Promise<Interest[]> {
  try {
    const raw = await fs.readFile(
      path.join(BRAINFEED, "interests.md"),
      "utf-8"
    );
    const lines = raw.split("\n");
    const interests: Interest[] = [];
    for (const line of lines) {
      // Match table rows like: | 1 | MCP servers | 0.95 | ...
      const match = line.match(
        /^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*([\d.]+)\s*\|/
      );
      if (match) {
        interests.push({
          rank: parseInt(match[1]),
          topic: match[2].trim(),
          weight: parseFloat(match[3]),
        });
      }
    }
    return interests;
  } catch {
    return [];
  }
}

export async function getScheduleConfig(): Promise<ScheduleConfig> {
  const defaults: ScheduleConfig = {
    relevance_threshold: 40,
    podcast_threshold: 70,
    max_score_per_batch: 10,
    style: "conversation",
    target_minutes: 15,
    max_items: 8,
    language: "en",
    voice_host_a: "en-US-AndrewNeural",
    voice_host_b: "en-US-EmmaNeural",
    solo_voice: "en-US-AndrewNeural",
    rescan_interval: "weekly",
    max_interests: 50,
  };

  try {
    const raw = await fs.readFile(
      path.join(BRAINFEED, "schedule.md"),
      "utf-8"
    );
    // Extract yaml values from code blocks
    const yamlBlocks = raw.match(/```yaml\n([\s\S]*?)```/g) || [];
    for (const block of yamlBlocks) {
      const content = block.replace(/```yaml\n?/, "").replace(/```/, "");
      for (const line of content.split("\n")) {
        const [key, ...rest] = line.split(":");
        if (key && rest.length) {
          const k = key.trim() as keyof ScheduleConfig;
          const v = rest.join(":").trim();
          if (k in defaults) {
            const parsed = Number(v);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const d = defaults as any;
            if (!isNaN(parsed) && typeof d[k] === "number") {
              d[k] = parsed;
            } else {
              d[k] = v;
            }
          }
        }
      }
    }
  } catch {
    // use defaults
  }

  return defaults;
}

export async function getQueueItems(): Promise<string[]> {
  try {
    const raw = await fs.readFile(path.join(BRAINFEED, "queue.md"), "utf-8");
    const lines = raw.split("\n");
    const items: string[] = [];
    let inQueued = false;
    for (const line of lines) {
      if (line.startsWith("## Queued")) inQueued = true;
      else if (line.startsWith("## ")) inQueued = false;
      if (inQueued && line.trim().startsWith("- [[")) {
        const match = line.match(/\[\[(.+?)\]\]/);
        if (match) items.push(match[1]);
      }
    }
    return items;
  } catch {
    return [];
  }
}

const GENERATED_DIR = path.join(BRAINFEED, "generated");

export async function getGeneratedArticles(): Promise<GeneratedArticle[]> {
  const files = await listMdFiles(GENERATED_DIR);
  const notes = await Promise.all(
    files.map((f) => readNote<GeneratedArticleFrontmatter>(GENERATED_DIR, f))
  );
  return notes.sort(
    (a, b) =>
      new Date(b.frontmatter.created).getTime() -
      new Date(a.frontmatter.created).getTime()
  );
}

export async function getGeneratedArticle(
  slug: string
): Promise<GeneratedArticle | null> {
  const filename = `${slug}.md`;
  try {
    return await readNote<GeneratedArticleFrontmatter>(GENERATED_DIR, filename);
  } catch {
    return null;
  }
}

const JOBS_PATH = path.join(BRAINFEED, "jobs.md");

export async function readJobs(): Promise<GenerationJob[]> {
  try {
    const raw = await fs.readFile(JOBS_PATH, "utf-8");
    const jobs: GenerationJob[] = [];
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("- id:")) continue;
      const fields: Record<string, string> = {};
      for (const part of trimmed.slice(2).split(" | ")) {
        const [k, ...v] = part.split(":");
        if (k && v.length) fields[k.trim()] = v.join(":").trim();
      }
      if (fields.id) {
        jobs.push({
          id: fields.id,
          slug: fields.slug ?? "",
          kind: (fields.kind as "article" | "video") ?? "article",
          output: fields.output ?? "article",
          status: (fields.status as GenerationJob["status"]) ?? "queued",
          startedAt: fields.started,
          completedAt: fields.completed,
          error: fields.error,
        });
      }
    }
    return jobs;
  } catch {
    return [];
  }
}

export async function writeJob(job: GenerationJob): Promise<void> {
  let raw: string;
  try {
    raw = await fs.readFile(JOBS_PATH, "utf-8");
  } catch {
    raw = `---\ntype: brainfeed-jobs\n---\n# Generation Jobs\n\n## Active\n\n## Completed\n`;
  }

  const entry = `- id: ${job.id} | slug: ${job.slug} | kind: ${job.kind} | output: ${job.output} | status: ${job.status}${job.startedAt ? ` | started: ${job.startedAt}` : ""}${job.completedAt ? ` | completed: ${job.completedAt}` : ""}${job.error ? ` | error: ${job.error}` : ""}`;

  // Check if job already exists — update it
  const lines = raw.split("\n");
  const existingIdx = lines.findIndex((l) => l.includes(`id: ${job.id}`));
  if (existingIdx >= 0) {
    lines[existingIdx] = entry;
    await fs.writeFile(JOBS_PATH, lines.join("\n"), "utf-8");
    return;
  }

  // New job — add under ## Active
  const activeIdx = lines.findIndex((l) => l.startsWith("## Active"));
  if (activeIdx >= 0) {
    lines.splice(activeIdx + 1, 0, "", entry);
  } else {
    lines.push("", entry);
  }
  await fs.writeFile(JOBS_PATH, lines.join("\n"), "utf-8");
}

export async function getLogTail(lines = 30): Promise<string> {
  try {
    const raw = await fs.readFile(path.join(BRAINFEED, "log.md"), "utf-8");
    return raw.split("\n").slice(-lines).join("\n");
  } catch {
    return "No log entries yet.";
  }
}
