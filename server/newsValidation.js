import { CATEGORIES } from './config.js';

export const ALLOWED_CATEGORIES = CATEGORIES.map((c) => c.id);

// CheckUpdate is Nigeria-focused. Deterministic signals are required in addition to AI classification.
export const NIGERIA_KEYWORDS = [
  'nigeria', 'nigerian', 'naija', 'nigerians', 'nigerian-born', 'nigeria-based',
  'lagos', 'abuja', 'fct', 'port harcourt', 'kano', 'ibadan', 'kaduna', 'enugu', 'benin city',
  'abia','adamawa','akwa ibom','anambra','bauchi','bayelsa','benue','borno','cross river','delta','ebonyi','edo','ekiti',
  'gombe','imo','jigawa','katsina','kebbi','kogi','kwara','nasarawa','niger','ogun','ondo','osun','oyo','plateau','rivers','sokoto','taraba','yobe','zamfara',
  'south-west','south west','south-east','south east','south-south','north-west','north west','north-east','north east','north-central','north central',
  'cbn','central bank of nigeria','federal government of nigeria','fg','nass','national assembly','senate','house of representatives',
  'president','nigeria president','naira','ngn','nigerian stock exchange','ngx','labp','jamb','waec','neco','nuc','nuba','nufus',
  'nigeria police','nigerian army','nigeria air force','nigerian navy','nscdc','efcc','icpc','dss','nysc',
  'nollywood','afrobeats','afro-beats','nigerian football','super eagles','super falcons','nigeria national football','npfl','nnpc','nipost','nigeria telecom','mtn nigeria','airtel nigeria','glo','9mobile',
];

const NIGERIAN_SOURCE_HINTS = [
  'punchng.com','premiumtimesng.com','thecable.ng','channelstv.com','vanguardngr.com','nairametrics.com','techcabal.com',
  'nation.africa','guardian.ng','tribuneonlineng.com','dailytrust.com','leadership.ng','businessday.ng','thisdaylive.com',
  'pmnewsnigeria.com','nigeriansina?world','news.nigeria','nigeria','ng.','.ng','bbc.com/news/world/africa','naira'
];

const INVALID_URL_RE = /^(javascript|data|file|vbscript):/i;
const TRACKING_PARAMS = ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','fbclid','gclid','mc_cid','mc_eid'];

export function normalizeCategory(value) {
  return String(value || '').trim();
}

export function isValidCategory(value) {
  return ALLOWED_CATEGORIES.includes(normalizeCategory(value));
}

export function isValidHttpUrl(value) {
  try {
    const u = new URL(String(value || '').trim());
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    if (INVALID_URL_RE.test(u.protocol + ':')) return false;
    if (!u.hostname || !u.hostname.includes('.')) return false;
    return true;
  } catch {
    return false;
  }
}

export function canonicalizeUrl(value = '') {
  try {
    const u = new URL(String(value).trim());
    TRACKING_PARAMS.forEach((k) => u.searchParams.delete(k));
    u.hash = '';
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
    let out = u.toString();
    if (out.endsWith('/')) out = out.slice(0, -1);
    return out;
  } catch {
    return String(value || '').trim().toLowerCase();
  }
}

export function isValidPublicationDate(value) {
  if (!value) return false;
  const d = new Date(value);
  return Number.isFinite(d.getTime());
}

function haystackFor(item = {}) {
  return [
    item.title, item.headline, item.summary, item.description, item.snippet, item.content, item.contentHtml,
    item.source, item.author, item.url, item.category, item.categoryHint, item.location,
  ].filter(Boolean).join(' ').toLowerCase();
}

function sourceText(item = {}) {
  return String(item.source || item.author || item.url || '').toLowerCase();
}

export function scoreNigeriaRelevance(item = {}) {
  const text = haystackFor(item);
  const source = sourceText(item);
  const reasons = [];

  let score = 0;
  for (const kw of NIGERIA_KEYWORDS) {
    if (text.includes(kw)) { score += kw.length > 6 ? 2 : 1; reasons.push(`keyword:${kw}`); }
  }
  for (const src of NIGERIAN_SOURCE_HINTS) {
    if (source.includes(src)) { score += 2; reasons.push(`source:${src}`); }
  }
  // Nigerian category itself is not enough, but helps combine with source/keywords.
  if (isValidCategory(item.category || item.categoryHint)) score += 0.5;

  const internationalSignals = /\b(usa|u\.s\.|united states|uk|united kingdom|london|paris|france|germany|china|india|israel|gaza|ukraine|russia|brazil|canada|australia|european union|world cup|global)\b/i.test(text);
  const nigeriaConnection = score > 0 || /nigeria|nigerian|naira|naija|lagos|abuja/i.test(text);
  const relevant = score >= 1 || (nigeriaConnection && !internationalSignals) || (internationalSignals && nigeriaConnection && score >= 2);

  return {
    relevant,
    score,
    reasons: [...new Set(reasons)].slice(0, 12),
    internationalSignals,
    nigeriaConnection,
  };
}

export function validateNewsCandidate(item = {}, categoryId = null) {
  const errors = [];
  const category = normalizeCategory(item.category || item.categoryHint || categoryId);
  const title = String(item.title || item.headline || '').trim();
  const summary = String(item.summary || item.description || item.snippet || item.content || '').trim();
  const url = String(item.url || item.link || '').trim();
  const publishedAt = item.publishedAt || item.published || item.pubDate || item.isoDate || null;

  if (!title || title.length < 8) errors.push('missing_or_short_title');
  if (!summary || summary.length < 12) errors.push('missing_or_short_description');
  if (!isValidHttpUrl(url)) errors.push('invalid_source_url');
  if (!isValidCategory(category)) errors.push('invalid_or_missing_category');
  if (categoryId && isValidCategory(categoryId) && isValidCategory(category) && category !== categoryId) errors.push('category_mismatch');

  // Source + date validation. Date may be flagged separately instead of silently inventing it.
  const dateValid = isValidPublicationDate(publishedAt);
  if (!dateValid) errors.push('missing_or_invalid_publication_date');

  const nigeria = scoreNigeriaRelevance({ ...item, category, summary, url });
  if (!nigeria.relevant) errors.push('not_nigeria_focused');

  return {
    ok: errors.length === 0,
    errors,
    category,
    categoryValid: isValidCategory(category),
    nigeriaRelevant: nigeria.relevant,
    nigeriaScore: nigeria.score,
    nigeriaReasons: nigeria.reasons,
    dateValid,
    canonicalUrl: canonicalizeUrl(url),
    title,
    summary,
  };
}

export function validatePublishableArticle(article = {}, existingArticles = []) {
  const errors = [];
  const category = normalizeCategory(article.category);
  const title = String(article.title || article.headline || '').trim();
  const summary = String(article.summary || article.description || '').trim();
  const content = String(article.content || article.contentHtml || article.body || '').trim();
  const image = String(article.image || article.imageUrl || '').trim();
  const sourceUrls = [
    article.sourceUrl, article.source, article.url,
    ...((article.sources || article.verification?.sources || []).map((s) => typeof s === 'string' ? s : s?.url).filter(Boolean)),
  ].filter(Boolean);

  if (!title || title.length < 8) errors.push('missing_or_short_title');
  if (!summary || summary.length < 12) errors.push('missing_or_short_summary');
  if (!content || content.length < 80) errors.push('article_too_short');
  if (!isValidCategory(category)) errors.push('invalid_or_missing_category');
  if (!image) errors.push('missing_image');
  if (sourceUrls.length === 0 && !article.sourceDiscoveryId) errors.push('missing_source');
  if (sourceUrls.some((u) => !isValidHttpUrl(u))) errors.push('invalid_source_url');

  const nigeria = scoreNigeriaRelevance({ ...article, title, summary, content, category });
  if (!nigeria.relevant) errors.push('not_nigeria_focused');

  const canonical = canonicalizeUrl(sourceUrls[0] || '');
  const titleKey = title.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const duplicate = (existingArticles || []).find((a) => {
    if (a.$id && article.$id && a.$id === article.$id) return false;
    const existingTitle = String(a.title || a.headline || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const existingUrls = [a.sourceUrl, a.source, a.url, ...((a.sources || a.verification?.sources || []).map(s => typeof s === 'string' ? s : s?.url).filter(Boolean))].filter(Boolean).map(canonicalizeUrl);
    return (canonical && existingUrls.includes(canonical)) || (titleKey && existingTitle === titleKey);
  });
  if (duplicate) errors.push('duplicate_article');

  return {
    ok: errors.length === 0,
    errors,
    categoryValid: isValidCategory(category),
    nigeriaRelevant: nigeria.relevant,
    nigeriaScore: nigeria.score,
    canonicalUrl: canonical,
  };
}
