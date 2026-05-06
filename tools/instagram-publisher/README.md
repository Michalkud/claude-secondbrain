# instagram-publisher

Publishes Instagram posts (Reels and carousels) authored as markdown files in your vault by the [`instagram-batch` skill](../../skills/skill-instagram-batch.md). Uses the Meta Graph API.

## Install

```bash
npm install
cp .env.example .env       # fill in your Meta Graph API credentials
```

You'll need:
- An **Instagram Business Account** linked to a **Facebook Page**
- A **Meta App** with `instagram_content_publish` permission
- A long-lived access token (valid 60 days; refresh via `npm run refresh-token`)

See the [Meta Graph API docs](https://developers.facebook.com/docs/instagram-api) for setup.

## Use

```bash
# verify auth works
npm run test-auth

# refresh token (every ~50 days)
npm run refresh-token

# publish all posts whose scheduled-date is today
npm run publish
```

## How it works

1. Reads markdown drafts from `brainfeed/instagram/` in your vault
2. Filters by today's `scheduled-date` and `status: ready`
3. Uploads media (images for carousels, videos for reels) to Meta
4. Creates the post via the Graph API
5. Writes the resulting `instagram-id` and `posted-date` back to the markdown frontmatter

## Limitations

- Carousel images must already exist as files referenced in the draft frontmatter
- Reels require an externally-hosted MP4 (Meta downloads it; can't upload directly)
