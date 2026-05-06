export interface ArticleFrontmatter {
  type: "brainfeed-article";
  created: string;
  published: string;
  source: string;
  "source-url": string;
  score: number;
  "matched-interests": string[];
  topics?: string[];
  tags: string[];
  status: string;
  "podcast-queued": boolean;
  "podcast-episode"?: number | null;
}

export interface VideoFrontmatter {
  type: "brainfeed-video" | "brainfeed-short";
  created: string;
  published: string;
  source: string;
  "source-url": string;
  score: number;
  "matched-interests": string[];
  topics?: string[];
  tags: string[];
  status: string;
  duration: number;
  channel: string;
  "video-id": string;
  "is-short": boolean;
  "podcast-queued": boolean;
  "podcast-episode"?: number | null;
}

export interface EpisodeFrontmatter {
  type: "brainfeed-episode";
  created: string;
  episode: number;
  title: string;
  duration: number;
  style: string;
  voices: string[];
  sources: string[];
  tags: string[];
  status: string;
  language?: string;
  script?: string;
}

export interface Note<T = Record<string, unknown>> {
  slug: string;
  filename: string;
  frontmatter: T;
  content: string;
  excerpt: string;
}

export type Article = Note<ArticleFrontmatter>;
export type Video = Note<VideoFrontmatter>;
export type Episode = Note<EpisodeFrontmatter>;

export interface ScheduleConfig {
  relevance_threshold: number;
  podcast_threshold: number;
  max_score_per_batch: number;
  style: string;
  target_minutes: number;
  max_items: number;
  language: string;
  voice_host_a: string;
  voice_host_b: string;
  solo_voice: string;
  rescan_interval: string;
  max_interests: number;
}

export interface Interest {
  rank: number;
  topic: string;
  weight: number;
}

export interface VaultStats {
  inbox: number;
  queue: number;
  articles: number;
  videos: number;
  episodes: number;
}

export interface LogEntry {
  date: string;
  time: string;
  type: string;
  details: string;
}

export type FeedItem =
  | (Article & { kind: "article" })
  | (Video & { kind: "video" });

export interface GeneratedArticleFrontmatter {
  type: "brainfeed-generated-article";
  created: string;
  "source-slug": string;
  "source-kind": "article" | "video";
  "source-url": string;
  title: string;
  "reading-time": number;
  tags: string[];
  topics: string[];
  status: string;
}

export type GeneratedArticle = Note<GeneratedArticleFrontmatter>;

export interface GenerationJob {
  id: string;
  slug: string;
  kind: "article" | "video";
  output: string;
  status: "queued" | "running" | "done" | "error";
  startedAt?: string;
  completedAt?: string;
  error?: string;
}

export interface TTSProgress {
  status: "idle" | "loading" | "running" | "done" | "error";
  current: number;
  total: number;
  percent: number;
  current_file: string;
  elapsed_seconds: number;
  eta_seconds: number;
  errors: string[];
}
