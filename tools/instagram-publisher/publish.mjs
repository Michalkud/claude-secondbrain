#!/usr/bin/env node

/**
 * Instagram Publisher — Posts approved drafts from brainfeed/instagram/ via Meta Graph API.
 *
 * Usage:
 *   node publish.mjs <post-file.md>        Publish a single post
 *   node publish.mjs --all                 Publish all approved posts scheduled for today or earlier
 *   node publish.mjs --test-auth           Verify API credentials
 *   node publish.mjs --refresh-token       Exchange token for a long-lived one
 *
 * Requires .env with:
 *   INSTAGRAM_ACCESS_TOKEN
 *   INSTAGRAM_BUSINESS_ACCOUNT_ID
 *   FACEBOOK_PAGE_ID (optional, for token refresh)
 */

import { readFileSync, writeFileSync, readdirSync } from "fs";
import { join, resolve } from "path";
import { fileURLToPath } from "url";
import matter from "gray-matter";
import "dotenv/config";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const VAULT_ROOT = resolve(__dirname, "../..");
const INSTAGRAM_DIR = join(VAULT_ROOT, "brainfeed/instagram");
const GRAPH_API = "https://graph.instagram.com/v22.0";
const GRAPH_FB_API = "https://graph.facebook.com/v22.0";

const {
  INSTAGRAM_ACCESS_TOKEN,
  INSTAGRAM_BUSINESS_ACCOUNT_ID,
  FACEBOOK_PAGE_ID,
} = process.env;

// ─── Helpers ────────────────────────────────────────────────────

function log(msg) {
  const ts = new Date().toISOString().slice(0, 19).replace("T", " ");
  console.log(`[${ts}] ${msg}`);
}

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

async function graphPost(url, params) {
  const body = new URLSearchParams(params);
  const res = await fetch(url, { method: "POST", body });
  const json = await res.json();
  if (json.error) {
    throw new Error(`Graph API: ${json.error.message} (code ${json.error.code})`);
  }
  return json;
}

async function graphGet(url) {
  const res = await fetch(url);
  const json = await res.json();
  if (json.error) {
    throw new Error(`Graph API: ${json.error.message} (code ${json.error.code})`);
  }
  return json;
}

// ─── Read post file ─────────────────────────────────────────────

function readPost(filePath) {
  const raw = readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);
  return { frontmatter: data, content, raw, filePath };
}

function extractCaption(content) {
  // Extract text between ## Caption and the next ---
  const captionMatch = content.match(/## Caption\n\n([\s\S]*?)(?=\n---)/);
  if (!captionMatch) return "";
  let caption = captionMatch[1].trim();

  // Extract hashtags
  const hashtagMatch = content.match(/## Hashtags\n\n([\s\S]*?)(?=\n---)/);
  if (hashtagMatch) {
    const hashtags = hashtagMatch[1].trim();
    caption += "\n\n.\n.\n.\n\n" + hashtags;
  }

  return caption;
}

function updatePostStatus(filePath, status, extras = {}) {
  const raw = readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);
  data.status = status;
  Object.assign(data, extras);
  const updated = matter.stringify(content, data);
  writeFileSync(filePath, updated);
}

// ─── Publishing ─────────────────────────────────────────────────

async function publishImagePost(caption, imageUrl) {
  log("Creating media container...");
  const container = await graphPost(
    `${GRAPH_API}/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media`,
    {
      image_url: imageUrl,
      caption,
      access_token: INSTAGRAM_ACCESS_TOKEN,
    }
  );

  log(`Container created: ${container.id}`);
  log("Publishing...");

  const result = await graphPost(
    `${GRAPH_API}/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media_publish`,
    {
      creation_id: container.id,
      access_token: INSTAGRAM_ACCESS_TOKEN,
    }
  );

  log(`Published! Media ID: ${result.id}`);
  return result.id;
}

async function publishCarousel(caption, imageUrls) {
  // Step 1: Create child containers
  const childIds = [];
  for (const url of imageUrls) {
    log(`Creating carousel child for: ${url.slice(0, 60)}...`);
    const child = await graphPost(
      `${GRAPH_API}/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media`,
      {
        image_url: url,
        is_carousel_item: "true",
        access_token: INSTAGRAM_ACCESS_TOKEN,
      }
    );
    childIds.push(child.id);
  }

  // Step 2: Create carousel container
  log("Creating carousel container...");
  const carousel = await graphPost(
    `${GRAPH_API}/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media`,
    {
      media_type: "CAROUSEL",
      children: childIds.join(","),
      caption,
      access_token: INSTAGRAM_ACCESS_TOKEN,
    }
  );

  // Step 3: Publish
  log("Publishing carousel...");
  const result = await graphPost(
    `${GRAPH_API}/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media_publish`,
    {
      creation_id: carousel.id,
      access_token: INSTAGRAM_ACCESS_TOKEN,
    }
  );

  log(`Carousel published! Media ID: ${result.id}`);
  return result.id;
}

async function publishReel(caption, videoUrl) {
  log("Creating reel container...");
  const container = await graphPost(
    `${GRAPH_API}/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media`,
    {
      media_type: "REELS",
      video_url: videoUrl,
      caption,
      access_token: INSTAGRAM_ACCESS_TOKEN,
    }
  );

  // Poll until ready
  log(`Reel container created: ${container.id}. Waiting for processing...`);
  let status = "IN_PROGRESS";
  while (status === "IN_PROGRESS") {
    await new Promise((r) => setTimeout(r, 5000));
    const check = await graphGet(
      `${GRAPH_API}/${container.id}?fields=status_code&access_token=${INSTAGRAM_ACCESS_TOKEN}`
    );
    status = check.status_code;
    log(`  Processing status: ${status}`);
  }

  if (status !== "FINISHED") {
    throw new Error(`Reel processing failed with status: ${status}`);
  }

  log("Publishing reel...");
  const result = await graphPost(
    `${GRAPH_API}/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media_publish`,
    {
      creation_id: container.id,
      access_token: INSTAGRAM_ACCESS_TOKEN,
    }
  );

  log(`Reel published! Media ID: ${result.id}`);
  return result.id;
}

// ─── Commands ───────────────────────────────────────────────────

async function testAuth() {
  if (!INSTAGRAM_ACCESS_TOKEN || !INSTAGRAM_BUSINESS_ACCOUNT_ID) {
    fail("Missing INSTAGRAM_ACCESS_TOKEN or INSTAGRAM_BUSINESS_ACCOUNT_ID in .env");
  }
  log("Testing API credentials...");
  const me = await graphGet(
    `${GRAPH_API}/${INSTAGRAM_BUSINESS_ACCOUNT_ID}?fields=id,username,name,profile_picture_url,followers_count,media_count&access_token=${INSTAGRAM_ACCESS_TOKEN}`
  );
  log(`Authenticated as: @${me.username} (${me.name})`);
  log(`Followers: ${me.followers_count}, Posts: ${me.media_count}`);
  log("Auth OK!");
  return me;
}

async function refreshToken() {
  if (!INSTAGRAM_ACCESS_TOKEN) {
    fail("Missing INSTAGRAM_ACCESS_TOKEN in .env");
  }
  log("Exchanging for long-lived token...");
  const result = await graphGet(
    `${GRAPH_FB_API}/oauth/access_token?grant_type=fb_exchange_token&client_id=${process.env.META_APP_ID}&client_secret=${process.env.META_APP_SECRET}&fb_exchange_token=${INSTAGRAM_ACCESS_TOKEN}`
  );
  log(`New token expires in ${Math.round(result.expires_in / 86400)} days`);
  log(`Token: ${result.access_token.slice(0, 20)}...`);
  log("Update your .env file with this new token.");
  return result;
}

async function publishPost(filePath) {
  const post = readPost(filePath);
  const { frontmatter, content } = post;

  if (frontmatter.status !== "approved") {
    log(`Skipping ${filePath} — status is "${frontmatter.status}", not "approved"`);
    return null;
  }

  const caption = extractCaption(content);
  if (!caption) {
    fail(`No caption found in ${filePath}`);
  }

  const format = frontmatter.format;
  const mediaUrls = frontmatter["media-urls"] || [];
  const mediaUrl = frontmatter["media-url"] || "";

  let mediaId;

  if (format === "carousel" && mediaUrls.length > 0) {
    mediaId = await publishCarousel(caption, mediaUrls);
  } else if (format === "reel" && mediaUrl) {
    mediaId = await publishReel(caption, mediaUrl);
  } else if (mediaUrl) {
    mediaId = await publishImagePost(caption, mediaUrl);
  } else {
    fail(
      `Post ${filePath} has format "${format}" but no media-url or media-urls in frontmatter. ` +
        `Add media-url (single image/reel URL) or media-urls (array of image URLs for carousel).`
    );
  }

  // Update frontmatter
  const today = new Date().toISOString().slice(0, 10);
  updatePostStatus(filePath, "posted", {
    "posted-date": today,
    "instagram-id": mediaId,
  });

  log(`Post updated: status → posted, instagram-id → ${mediaId}`);
  return mediaId;
}

async function publishAll() {
  const today = new Date().toISOString().slice(0, 10);
  const files = readdirSync(INSTAGRAM_DIR)
    .filter((f) => f.endsWith(".md") && f !== "tracker.md")
    .map((f) => join(INSTAGRAM_DIR, f));

  let published = 0;
  for (const file of files) {
    const raw = readFileSync(file, "utf-8");
    const { data } = matter(raw);

    if (data.status !== "approved") continue;
    if (data["scheduled-date"] > today) {
      log(`Skipping ${file} — scheduled for ${data["scheduled-date"]} (future)`);
      continue;
    }

    try {
      await publishPost(file);
      published++;
    } catch (err) {
      log(`Failed to publish ${file}: ${err.message}`);
    }
  }

  log(`Published ${published} post(s)`);
  return published;
}

// ─── Main ───────────────────────────────────────────────────────

const args = process.argv.slice(2);

if (args.includes("--test-auth")) {
  await testAuth();
} else if (args.includes("--refresh-token")) {
  await refreshToken();
} else if (args.includes("--all")) {
  await publishAll();
} else if (args[0]) {
  const filePath = resolve(args[0]);
  await publishPost(filePath);
} else {
  console.log(`
Instagram Publisher — Upgrade & Recover

Usage:
  node publish.mjs <post-file.md>    Publish a single approved post
  node publish.mjs --all             Publish all approved posts due today
  node publish.mjs --test-auth       Test API credentials
  node publish.mjs --refresh-token   Exchange for long-lived token

Posts must have status: approved in frontmatter.
Media must be hosted at a public URL (set media-url or media-urls in frontmatter).
  `);
}
