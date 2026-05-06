const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 3847;
const VAULT = path.resolve(__dirname, '../..');
const DIRS = {
  articles: path.join(VAULT, 'brainfeed/articles'),
  generated: path.join(VAULT, 'brainfeed/generated'),
  videos: path.join(VAULT, 'brainfeed/videos'),
  podcasts: path.join(VAULT, 'brainfeed/podcasts/episodes'),
};
const AUDIO_DIR = path.join(VAULT, 'brainfeed/podcasts/audio');
const VALID_STATUSES = new Set(['read', 'unread']);

function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw };
  const meta = {};
  for (const line of match[1].split('\n')) {
    const m = line.match(/^(\S+):\s*(.+)$/);
    if (m) {
      let val = m[2].trim();
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
      if (val.startsWith('[') && val.endsWith(']')) {
        val = val.slice(1, -1).split(',').map(s => s.trim().replace(/^"|"$/g, ''));
      } else if (val === 'true') val = true;
      else if (val === 'false') val = false;
      else if (/^\d+$/.test(val)) val = parseInt(val, 10);
      meta[m[1]] = val;
    }
  }
  return { meta, body: match[2] };
}

function readArticles(sinceDate) {
  const articles = [];
  for (const [kind, dir] of Object.entries(DIRS)) {
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.md')) continue;
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      const raw = fs.readFileSync(filePath, 'utf-8');
      const { meta, body } = parseFrontmatter(raw);

      if (sinceDate && meta.created && meta.created < sinceDate) continue;

      const slug = file.replace('.md', '');
      let duration = meta.duration || '';
      let audioUrl = null;
      if (kind === 'podcasts') {
        if (typeof meta.duration === 'number') duration = formatDuration(meta.duration);
        audioUrl = `/audio/${slug}`;
      }

      const isRead = meta.read === true || meta.status === 'read';

      articles.push({
        slug,
        kind,
        title: meta.title || body.match(/^#\s+(.+)$/m)?.[1] || slug,
        score: meta.score || 0,
        created: meta.created || '',
        published: meta.published || meta.created || '',
        source: meta.source || '',
        sourceUrl: meta['source-url'] || '',
        topics: Array.isArray(meta.topics) ? meta.topics : [],
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        status: meta.status || 'unread',
        isRead,
        readingTime: meta['reading-time'] || 0,
        duration,
        channel: meta.channel || '',
        audioUrl,
        body,
        modifiedAt: stat.mtimeMs,
      });
    }
  }
  return articles.sort((a, b) => (b.score || 0) - (a.score || 0));
}

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const iface of Object.values(interfaces)) {
    for (const addr of iface) {
      if (addr.family === 'IPv4' && !addr.internal) return addr.address;
    }
  }
  return '127.0.0.1';
}

function findArticleFile(slug) {
  for (const dir of Object.values(DIRS)) {
    const candidate = path.join(dir, `${slug}.md`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function setReadInFrontmatter(raw, isRead) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return null;
  const fmLines = match[1].split('\n');
  const value = isRead ? 'true' : 'false';
  let found = false;
  for (let i = 0; i < fmLines.length; i++) {
    if (/^read:\s*/.test(fmLines[i])) {
      fmLines[i] = `read: ${value}`;
      found = true;
      break;
    }
  }
  if (!found) fmLines.push(`read: ${value}`);
  return `---\n${fmLines.join('\n')}\n---\n${match[2]}`;
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');

  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.statusCode = 204;
    res.end();
    return;
  }

  res.setHeader('Content-Type', 'application/json');

  if (url.pathname.startsWith('/audio/')) {
    const slug = decodeURIComponent(url.pathname.slice('/audio/'.length));
    if (slug.includes('/') || slug.includes('..')) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'invalid slug' }));
      return;
    }
    const file = path.join(AUDIO_DIR, `${slug}.mp3`);
    if (!fs.existsSync(file)) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'audio not found' }));
      return;
    }
    const stat = fs.statSync(file);
    const range = req.headers.range;
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', 'audio/mpeg');
    if (range) {
      const m = range.match(/bytes=(\d*)-(\d*)/);
      const start = m && m[1] ? parseInt(m[1], 10) : 0;
      const end = m && m[2] ? parseInt(m[2], 10) : stat.size - 1;
      if (isNaN(start) || isNaN(end) || start > end || end >= stat.size) {
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${stat.size}`);
        res.end();
        return;
      }
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
      res.setHeader('Content-Length', String(end - start + 1));
      fs.createReadStream(file, { start, end }).pipe(res);
    } else {
      res.statusCode = 200;
      res.setHeader('Content-Length', String(stat.size));
      fs.createReadStream(file).pipe(res);
    }
    return;
  }

  if (url.pathname === '/articles') {
    const since = url.searchParams.get('since') || null;
    const articles = readArticles(since);
    // Return without body for list endpoint to save bandwidth
    const list = articles.map(({ body, ...rest }) => rest);
    res.end(JSON.stringify(list));
  } else if (req.method === 'PUT' && url.pathname.startsWith('/article/') && url.pathname.endsWith('/read')) {
    const middle = url.pathname.slice('/article/'.length, -'/read'.length);
    const slug = decodeURIComponent(middle);
    if (!slug || slug.includes('/') || slug.includes('..')) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'invalid slug' }));
      return;
    }
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        if (typeof payload.read !== 'boolean') {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'read (boolean) required' }));
          return;
        }
        const file = findArticleFile(slug);
        if (!file) {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: 'not found' }));
          return;
        }
        const raw = fs.readFileSync(file, 'utf-8');
        const updated = setReadInFrontmatter(raw, payload.read);
        if (updated === null) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'no frontmatter in source file' }));
          return;
        }
        const tmp = `${file}.tmp`;
        fs.writeFileSync(tmp, updated);
        fs.renameSync(tmp, file);
        console.log(`Marked ${slug} as ${payload.read ? 'read' : 'unread'}`);
        res.end(JSON.stringify({ ok: true, slug, read: payload.read }));
      } catch (e) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  } else if (url.pathname.startsWith('/article/')) {
    const slug = decodeURIComponent(url.pathname.slice('/article/'.length));
    const all = readArticles(null);
    const article = all.find(a => a.slug === slug);
    if (article) {
      res.end(JSON.stringify(article));
    } else {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'not found' }));
    }
  } else if (url.pathname === '/sync') {
    const since = url.searchParams.get('since') || null;
    const articles = readArticles(since);
    res.end(JSON.stringify(articles));
  } else if (url.pathname === '/inbox' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { filename, content } = JSON.parse(body);
        if (!filename || !content) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'filename and content required' }));
          return;
        }
        const safe = filename.replace(/[^a-z0-9._-]/gi, '-');
        const inboxDir = path.join(VAULT, 'inbox');
        if (!fs.existsSync(inboxDir)) fs.mkdirSync(inboxDir, { recursive: true });
        fs.writeFileSync(path.join(inboxDir, safe), content);
        console.log(`Received note: ${safe}`);
        res.end(JSON.stringify({ ok: true, file: safe }));
      } catch (e) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  } else if (url.pathname === '/inbox-image' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { filename, data } = JSON.parse(body);
        if (!filename || !data) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'filename and data required' }));
          return;
        }
        const safe = filename.replace(/[^a-z0-9._-]/gi, '-');
        const attachDir = path.join(VAULT, '_attachments');
        if (!fs.existsSync(attachDir)) fs.mkdirSync(attachDir, { recursive: true });
        const buf = Buffer.from(data, 'base64');
        fs.writeFileSync(path.join(attachDir, safe), buf);
        console.log(`Received drawing: ${safe} (${buf.length} bytes)`);
        res.end(JSON.stringify({ ok: true, file: safe }));
      } catch (e) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  } else {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'not found' }));
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const ip = getLocalIP();
  console.log(`BrainFeed server running at:`);
  console.log(`  Local:   http://localhost:${PORT}`);
  console.log(`  Network: http://${ip}:${PORT}`);
  console.log(`\nServing from: ${VAULT}/brainfeed/`);
  console.log(`Configure iPad app with: http://${ip}:${PORT}`);
});
