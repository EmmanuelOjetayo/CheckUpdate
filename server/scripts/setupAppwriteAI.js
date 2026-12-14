import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { Client, Databases } from 'node-appwrite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const databaseId = process.env.APPWRITE_DATABASE_ID;

if (!endpoint || !projectId || !apiKey || !databaseId) {
  console.error('Missing APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY, or APPWRITE_DATABASE_ID in server/.env');
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const databases = new Databases(client);

const collections = [
  {
    id: process.env.APPWRITE_AI_JOBS_COLLECTION_ID || 'ai_jobs',
    name: 'AI Jobs',
    attributes: [
      ['string', 'trigger', 32, true],
      ['string', 'status', 32, true],
      ['string', 'startedAt', 64, true],
      ['string', 'completedAt', 64, false],
      ['string', 'error', 1000, false],
      ['string', 'statsJson', 10000, false],
      ['string', 'categoriesJson', 2000, false],
    ],
    indexes: [['key', 'status_idx', 'status'], ['key', 'startedAt_idx', 'startedAt']]
  },
  {
    id: process.env.APPWRITE_AI_DRAFTS_COLLECTION_ID || 'ai_drafts',
    name: 'AI Drafts',
    attributes: [
      ['string', 'jobId', 64, false],
      ['string', 'headline', 255, true],
      ['string', 'slug', 255, true],
      ['string', 'summary', 1000, false],
      ['string', 'contentHtml', 65535, false],
      ['string', 'category', 64, true],
      ['string', 'status', 40, true],
      ['string', 'verificationStatus', 40, false],
      ['string', 'verificationJson', 16000, false],
      ['string', 'sourcesJson', 16000, false],
      ['string', 'imageUrl', 1000, false],
      ['string', 'imageFileId', 128, false],
      ['string', 'author', 128, false],
      ['string', 'approvedBy', 128, false],
      ['string', 'approvedAt', 64, false],
      ['string', 'publishedAt', 64, false],
      ['string', 'publishedArticleId', 128, false],
      ['string', 'reviewNotes', 2000, false],
    ],
    indexes: [['key', 'status_idx', 'status'], ['key', 'category_idx', 'category'], ['key', 'slug_idx', 'slug']]
  },
  {
    id: process.env.APPWRITE_AI_LOGS_COLLECTION_ID || 'ai_logs',
    name: 'AI Logs',
    attributes: [
      ['string', 'level', 16, true],
      ['string', 'message', 500, true],
      ['string', 'metaJson', 16000, false],
      ['string', 'at', 64, true],
      ['string', 'jobId', 64, false],
      ['string', 'draftId', 64, false],
    ],
    indexes: [['key', 'level_idx', 'level'], ['key', 'at_idx', 'at'], ['key', 'jobId_idx', 'jobId']]
  },
];

async function ensureCollection(col) {
  try {
    await databases.getCollection(databaseId, col.id);
    console.log(`Collection exists: ${col.id}`);
  } catch {
    await databases.createCollection(databaseId, col.id, col.name);
    console.log(`Created collection: ${col.id}`);
  }

  for (const [type, key, size, required] of col.attributes) {
    try {
      if (type === 'string') await databases.createStringAttribute(databaseId, col.id, key, size, required);
      console.log(`  attr ok: ${key}`);
    } catch (err) {
      if (String(err?.message || err).includes('already exists')) console.log(`  attr exists: ${key}`);
      else console.warn(`  attr warn ${key}:`, err.message);
    }
  }

  // Attributes may take time to become available before indexing.
  console.log(`  Waiting for attributes on ${col.id}...`);
  await new Promise((r) => setTimeout(r, 2500));

  for (const [type, key, attr] of col.indexes) {
    try {
      await databases.createIndex(databaseId, col.id, key, type, [attr]);
      console.log(`  index ok: ${key}`);
    } catch (err) {
      if (String(err?.message || err).includes('already exists')) console.log(`  index exists: ${key}`);
      else console.warn(`  index warn ${key}:`, err.message);
    }
  }
}

for (const col of collections) {
  await ensureCollection(col);
}

console.log('Appwrite AI schema setup complete.');