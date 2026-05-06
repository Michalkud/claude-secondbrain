---
type: skill
created: 2026-04-13
tags: [workflow, instagram, publishing, automation]
status: active
---
# Skill: Instagram Post

## Trigger
`/instagram-post` or "publish instagram", "post to instagram", "send approved posts"

## Purpose
Check for approved Instagram posts in `brainfeed/instagram/` and publish them via Meta Graph API. Can be run manually or by a scheduled agent.

## Before You Start
1. Verify credentials exist: `tools/instagram-publisher/.env` must have `INSTAGRAM_ACCESS_TOKEN` and `INSTAGRAM_BUSINESS_ACCOUNT_ID`
2. Test auth: run `node tools/instagram-publisher/publish.mjs --test-auth` — must show account info
3. Scan `brainfeed/instagram/` for posts with `status: approved`

## Step 1: Find Approved Posts

List all `.md` files in `brainfeed/instagram/` (excluding `tracker.md`).

For each file, read frontmatter. Select posts where:
- `status: approved`
- `scheduled-date` <= today
- `media-url` or `media-urls` is set (media must be hosted at a public URL)

If no posts are ready:
- Check if there are approved posts missing media URLs → inform user they need to upload media and add the URL
- Check if there are drafts that haven't been reviewed → inform user
- Exit gracefully

## Step 2: Publish Each Post

For each approved post:

```bash
cd /path/to/SecondBrain/tools/instagram-publisher
node publish.mjs "/path/to/SecondBrain/brainfeed/instagram/YYYY-MM-DD-slug.md"
```

The script will:
- Read the caption and hashtags from the markdown
- Post to Instagram via Meta Graph API
- Update the frontmatter: `status: posted`, `posted-date`, `instagram-id`

If publishing fails:
- Log the error
- Do NOT change the post status (leave as `approved` for retry)
- Continue with next post

## Step 3: Update Tracker

After publishing, update `brainfeed/instagram/tracker.md`:
- Change status from `draft` to `posted` for published posts in the Used Ideas table

## Step 4: Log

Append to `log.md`:
```
### Instagram Post: [date]
- Published: [count] posts
- Posts: [list of slugs with instagram IDs]
- Failed: [count] (if any, list errors)
```

## Media Hosting

The Meta Graph API requires media at public URLs. Options for hosting:
1. **Cloudinary** (free tier): Upload images, get URL back
2. **GitHub raw URLs**: Push image to a public repo
3. **Any public web server**: Direct image URL ending in .jpg/.png

The user adds the URL to the post's frontmatter:
- Single image: `media-url: "https://..."`
- Carousel: `media-urls: ["https://url1", "https://url2", ...]`
- Reel: `media-url: "https://...video-url..."` (format must be `reel`)

## Token Refresh

The access token expires after 60 days. To refresh:

```bash
cd /path/to/SecondBrain/tools/instagram-publisher
node publish.mjs --refresh-token
```

Then update the token in `.env`. Also requires `META_APP_ID` and `META_APP_SECRET` in `.env`.

## Rules
- Never publish posts with `status: draft` — only `approved`
- Never publish posts scheduled for the future
- Always verify auth before publishing (`--test-auth`)
- If token is expired, inform user to refresh before publishing
- Log every publish attempt (success or failure)
