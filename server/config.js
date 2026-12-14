import dotenv from 'dotenv';

dotenv.config({ path: new URL('./.env', import.meta.url) });

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const list = (value, fallback = []) =>
  String(value || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

export const config = {
  port: num(process.env.PORT, 8787),
  frontendOrigins: list(process.env.FRONTEND_ORIGIN, ['http://localhost:5173']),
  // Primary frontend URL used to build clickable admin review links in batch emails.
  frontendUrl: (process.env.AI_FRONTEND_URL || list(process.env.FRONTEND_ORIGIN, ['http://localhost:5173'])[0] || 'http://localhost:5173').replace(/\/$/, ''),
  timezone: process.env.AI_RESEARCH_TIMEZONE || 'Africa/Lagos',
  // 300 minutes = 5 hours. Also used as the idempotency window for scheduled digest cycles.
  intervalMinutes: num(process.env.AI_RESEARCH_INTERVAL_MINUTES, 300),
  researchEnabled: String(process.env.AI_RESEARCH_ENABLED || 'false').toLowerCase() === 'true',
  adminEmails: list(process.env.AI_ADMIN_EMAILS),
  keepAliveUrl: process.env.KEEPALIVE_URL || '',
  // Consolidated verified-news digest settings.
  digest: {
    itemsPerCategory: num(process.env.AI_DIGEST_ITEMS_PER_CATEGORY, 8),
    recentDays: num(process.env.AI_DIGEST_RECENT_DAYS, 7),
    emailRetries: num(process.env.AI_DIGEST_EMAIL_RETRIES, 3),
    minContentChars: num(process.env.AI_DIGEST_MIN_CONTENT_CHARS, 200),
    sameEventThreshold: 0.6,
  },
  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    primaryModel: process.env.GROQ_PRIMARY_MODEL || 'openai/gpt-oss-120b',
    fallbackModels: list(process.env.GROQ_FALLBACK_MODELS, ['openai/gpt-oss-20b', 'qwen/qwen3.8-27b']),
    baseUrl: process.env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1',
    timeoutMs: num(process.env.GROQ_REQUEST_TIMEOUT_MS, 45000),
    maxRetriesPerModel: num(process.env.GROQ_MAX_RETRIES_PER_MODEL, 2),
  },
  appwrite: {
    endpoint: process.env.APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1',
    projectId: process.env.APPWRITE_PROJECT_ID || '',
    databaseId: process.env.APPWRITE_DATABASE_ID || '',
    newsCollectionId: process.env.APPWRITE_NEWS_COLLECTION_ID || 'news',
    bannersCollectionId: process.env.APPWRITE_BANNERS_COLLECTION_ID || 'banners',
    imagesBucketId: process.env.APPWRITE_IMAGES_BUCKET_ID || '',
    apiKey: process.env.APPWRITE_API_KEY || '',
  },
  email: {
    enabled: String(process.env.AI_EMAIL_ENABLED || 'false').toLowerCase() === 'true',
    from: process.env.AI_EMAIL_FROM || '',
    recipients: list(process.env.AI_EMAIL_RECIPIENTS),
    smtp: {
      host: process.env.SMTP_HOST || '',
      port: num(process.env.SMTP_PORT, 587),
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  },
};

export const CATEGORIES = [
  { id: 'BreakingNews', label: 'Breaking News', queries: ['Nigeria breaking news', 'Nigeria latest news'] },
  { id: 'Politics', label: 'Politics', queries: ['Nigeria politics government policy', 'National Assembly Nigeria news'] },
  { id: 'Business', label: 'Business', queries: ['Nigeria business economy market', 'CBN Nigeria finance news'] },
  { id: 'Tech', label: 'Tech', queries: ['Nigeria technology startups telecom', 'Nigeria cybersecurity AI news'] },
  { id: 'Lifestyle', label: 'Lifestyle', queries: ['Nigeria lifestyle health travel culture', 'Nigeria wellness trends'] },
  { id: 'Entertainment', label: 'Entertainment', queries: ['Nigeria entertainment Nollywood music', 'Afrobeats Nigeria celebrity news'] },
  { id: 'Opportunities', label: 'Opportunities', queries: ['Nigeria grants opportunities youth programs', 'Nigeria fellowships training opportunities'] },
  { id: 'Jobs', label: 'Jobs', queries: ['Nigeria jobs vacancies recruitment', 'Nigeria career employment news'] },
  { id: 'Society', label: 'Society', queries: ['Nigeria society community development', 'Nigeria education security social issues'] },
  { id: 'Scholarship', label: 'Scholarships', queries: ['Nigeria scholarships students education funding', 'JAMB WAEC university scholarship Nigeria'] },
];
