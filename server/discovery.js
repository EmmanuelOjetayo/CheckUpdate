import Parser from 'rss-parser';
import * as cheerio from 'cheerio';
import crypto from 'crypto';
import { CATEGORIES, config } from './config.js';

const parser = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': 'CheckUpdateAI/1.0 (+https://checkupdate.ng)' },
});

const SOURCE_REGISTRY = [
  { name: 'Punch', rss: 'https://punchng.com/feed/', categories: ['BreakingNews','Politics','Business','Society'] },
  { name: 'Premium Times', rss: 'https://www.premiumtimesng.com/feed', categories: ['BreakingNews','Politics','Business','Society'] },
  { name: 'TheCable', rss: 'https://www.thecable.ng/feed', categories: ['BreakingNews','Politics','Business','Tech'] },
  { name: 'Channels TV', rss: 'https://www.channelstv.com/feed/', categories: ['BreakingNews','Politics','Business','Society'] },
  { name: 'Vanguard', rss: 'https://www.vanguardngr.com/feed/', categories: ['BreakingNews','Politics','Business','Entertainment','Sports'] },
  { name: 'TechCabal', rss: 'https://techcabal.com/feed/', categories: ['Tech','Business'] },
  { name: 'Nairametrics', rss: 'https://nairametrics.com/feed/', categories: ['Business','Tech'] },
];

const normalizeUrl = (url = '') => {
  try {
    const u = new URL(url);
    ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','fbclid','gclid'].forEach((k) => u.searchParams.delete(k));
    u.hash = '';
    return u.toString();
  } catch { return String(url || '').trim(); }
};

export const fingerprint = (text = '') => crypto
  .createHash('sha1')
  .update(String(text).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim())
  .digest('hex');

const googleNewsRss = (query) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(query + ' when:1d')}&hl=en-NG&gl=NG&ceid=NG:en`;

async function fetchRss(url, sourceName, categoryHint) {
  try {
    const feed = await parser.parseURL(url);
    return (feed.items || []).slice(0, 12).map((item) => ({
      title: item.title?.trim() || '',
      url: normalizeUrl(item.link || item.guid || ''),
      snippet: (item.contentSnippet || item.content || item.summary || '').replace(/\s+/g, ' ').trim().slice(0, 500),
      publishedAt: item.isoDate || item.pubDate || null,
      source: sourceName || feed.title || 'RSS',
      categoryHint,
    })).filter((i) => i.title && i.url);
  } catch (err) {
    return [];
  }
}

export async function scrapeArticle(url) {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'CheckUpdateAI/1.0 (+https://checkupdate.ng)' },
    });
    clearTimeout(t);
    if (!res.ok) return { ok: false, status: res.status };
    const html = await res.text();
    const $ = cheerio.load(html);
    $('script,style,noscript,svg,iframe,nav,footer,header,form').remove();
    const title = $('meta[property="og:title"]').attr('content') || $('title').text() || '';
    const description = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';
    const published = $('meta[property="article:published_time"]').attr('content') || $('time').attr('datetime') || '';
    // Legitimately available image from the publisher's own Open Graph / Twitter tags.
    const image = $('meta[property="og:image"]').attr('content')
      || $('meta[name="twitter:image"]').attr('content')
      || $('meta[property="og:image:secure_url"]').attr('content')
      || '';
    const paragraphs = [];
    $('article p, main p, .entry-content p, .post-content p, p').each((_, el) => {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length > 60) paragraphs.push(text);
    });
    const content = paragraphs.slice(0, 12).join('\n\n').slice(0, 6000);
    return { ok: true, title: title.trim(), description: description.trim(), published, image: image.trim(), content };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

export async function discoverCategoryNews(categoryId, { maxItems = 8 } = {}) {
  const category = CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return [];

  const tasks = [];
  for (const q of category.queries) {
    tasks.push(fetchRss(googleNewsRss(q), 'Google News RSS', categoryId));
  }
  for (const src of SOURCE_REGISTRY) {
    if (src.categories.includes(categoryId) || categoryId === 'BreakingNews') {
      tasks.push(fetchRss(src.rss, src.name, categoryId));
    }
  }

  const results = await Promise.allSettled(tasks);
  const items = [];
  const seen = new Set();
  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    for (const item of r.value) {
      const key = normalizeUrl(item.url) || fingerprint(item.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      items.push({ ...item, categoryHint: categoryId, urlKey: key, titleHash: fingerprint(item.title) });
    }
  }

  items.sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));
  return items.slice(0, maxItems);
}

export async function discoverAllCategories({ perCategory = 6 } = {}) {
  const all = [];
  for (const cat of CATEGORIES) {
    const items = await discoverCategoryNews(cat.id, { maxItems: perCategory });
    all.push(...items.map((i) => ({ ...i, categoryId: cat.id })));
  }
  // global dedupe
  const seen = new Set();
  return all.filter((i) => {
    const k = i.urlKey || fingerprint(i.title);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ── Multi-source corroboration ─────────────────────────────────────────────────
// Finds independent publishers covering the same story so claims can be
// cross-checked instead of verifying against a single source.
const STOPWORDS = new Set(['the','a','an','and','or','to','in','on','for','of','at','by','is','are','was','were','with','from','after','over','new','says','say','this','that']);

const titleTokens = (text = '') => String(text)
  .toLowerCase()
  .replace(/\s+-\s+[^-]+$/, '') // drop publisher suffix
  .replace(/[^a-z0-9\s]/g, ' ')
  .split(/\s+/)
  .filter((w) => w.length > 3 && !STOPWORDS.has(w));

const publisherFromTitle = (title, fallback) => {
  const m = String(title || '').match(/\s+-\s+([^-]+)$/);
  return (m && m[1].trim()) || fallback || 'Independent source';
};

const titleOverlapCount = (a = '', b = '') => {
  const setB = new Set(titleTokens(b));
  return titleTokens(a).filter((w) => setB.has(w)).length;
};

export async function findCorroboratingSources(candidate, { maxSources = 4 } = {}) {
  const title = String(candidate?.title || '').trim();
  if (!title) return [];
  const cleanTitle = title.replace(/\s+-\s+[^-]+$/, '').trim();
  const words = titleTokens(cleanTitle).slice(0, 12).join(' ');
  const query = words || cleanTitle;

  // Google News search plus each configured Nigerian publisher feed.
  const feedTasks = [fetchRss(googleNewsRss(query), 'Google News RSS', candidate.categoryHint || null)];
  for (const src of SOURCE_REGISTRY) {
    feedTasks.push(fetchRss(src.rss, src.name, candidate.categoryHint || null));
  }
  const feeds = await Promise.allSettled(feedTasks);

  const results = [];
  const seenUrls = new Set([normalizeUrl(candidate.url || '')]);
  const primaryTokens = new Set(titleTokens(cleanTitle));

  for (const r of feeds) {
    if (r.status !== 'fulfilled') continue;
    for (const item of r.value) {
      const url = normalizeUrl(item.url);
      if (!url || seenUrls.has(url)) continue;
      // Require meaningful title-token overlap so unrelated stories are excluded.
      const overlap = titleTokens(item.title).filter((w) => primaryTokens.has(w)).length;
      if (overlap < 2) continue;
      seenUrls.add(url);
      const source = item.source === 'Google News RSS'
        ? publisherFromTitle(item.title, 'Google News')
        : item.source;
      results.push({ ...item, source });
      if (results.length >= maxSources) break;
    }
    if (results.length >= maxSources) break;
  }

  // Scrape each corroborating source for evidence text.
  const scraped = await Promise.all(results.map(async (item) => {
    const page = await scrapeArticle(item.url);
    return {
      title: item.title,
      url: item.url,
      source: item.source || 'Independent source',
      publishedAt: item.publishedAt || null,
      content: page.ok ? (page.content || '') : '',
      description: page.ok ? (page.description || item.snippet || '') : (item.snippet || ''),
      image: page.ok ? (page.image || '') : '',
      ok: page.ok,
    };
  }));

  return scraped.filter((s) => s.ok || s.description);
}

// Same-event detection across different publishers (not just identical URLs).
export function isSameEvent(a = {}, b = {}) {
  const ta = titleTokens(a.title || a.headline || '');
  const tb = titleTokens(b.title || b.headline || '');
  if (!ta.length || !tb.length) return false;
  const setA = new Set(ta);
  const setB = new Set(tb);
  const intersection = [...setA].filter((w) => setB.has(w)).length;
  const union = new Set([...setA, ...setB]).size;
  const jaccard = union ? intersection / union : 0;
  return jaccard >= (config?.digest?.sameEventThreshold || 0.6);
}
