import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const getPaths = () => {
  // AI_STORE_DIR allows production/staging to pin the store location explicitly,
  // independent of the process working directory. When unset, the default is
  // CWD-relative (preserving the existing test harness which uses chdir()).
  const dataDir = process.env.AI_STORE_DIR
    ? path.resolve(process.env.AI_STORE_DIR)
    : path.resolve(process.cwd(), 'server', 'data');
  return { dataDir, storeFile: path.join(dataDir, 'ai-store.json') };
};

const emptyStore = () => ({
  version: 2,
  settings: {
    researchEnabled: false,
    intervalMinutes: 300,
    categories: ['BreakingNews','Politics','Business','Tech','Lifestyle','Entertainment','Opportunities','Jobs','Society','Scholarship'],
  },
  jobs: [],
  discoveries: [],
  stories: [],
  drafts: [],
  reviews: [],
  notifications: [], // email/job notifications (legacy)
  inAppNotifications: [],
  // Consolidated digest cycles (one cycle = one email, idempotent by cycleId).
  digestRuns: [],
  logs: [],
  usage: [],
  seen: { urls: {}, titleHashes: {} },
});

let writeQueue = Promise.resolve();

async function ensureStore() {
  const { dataDir, storeFile } = getPaths();
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(storeFile);
  } catch {
    await fs.writeFile(storeFile, JSON.stringify(emptyStore(), null, 2), 'utf8');
  }
}

export async function readStore() {
  await ensureStore();
  const { storeFile } = getPaths();
  const raw = await fs.readFile(storeFile, 'utf8');
  try {
    const parsed = JSON.parse(raw);
    const base = emptyStore();
    return {
      ...base,
      ...parsed,
      seen: { ...base.seen, ...(parsed.seen || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      inAppNotifications: Array.isArray(parsed.inAppNotifications) ? parsed.inAppNotifications : [],
    };
  } catch {
    const fresh = emptyStore();
    await fs.writeFile(storeFile, JSON.stringify(fresh, null, 2), 'utf8');
    return fresh;
  }
}

export async function updateStore(mutator) {
  const op = writeQueue.then(async () => {
    const store = await readStore();
    let next = await mutator(store);
    // Defensive: mutators must return the store object. If a mutator returns a
    // non-object (e.g. a boolean), fall back to the original store so a bad
    // return value cannot corrupt the write queue or crash the pipeline.
    if (!next || typeof next !== 'object' || Array.isArray(next)) {
      console.error('updateStore: mutator returned a non-object value; falling back to unmodified store');
      next = store;
    }
    next.updatedAt = new Date().toISOString();
    const { storeFile } = getPaths();
    await fs.writeFile(storeFile, JSON.stringify(next, null, 2), 'utf8');
    return next;
  });
  writeQueue = op.catch((err) => {
    console.error('Store write error', err);
  });
  return op;
}

export const uid = (prefix = 'id') => `${prefix}_${crypto.randomBytes(8).toString('hex')}`;

export function pushLog(store, level, message, meta = {}) {
  store.logs.unshift({
    id: uid('log'),
    level,
    message,
    meta,
    at: new Date().toISOString(),
  });
  store.logs = store.logs.slice(0, 500);
}

export function recordUsage(store, entry) {
  store.usage.unshift({ id: uid('usage'), at: new Date().toISOString(), ...entry });
  store.usage = store.usage.slice(0, 1000);
}

export function addInAppNotification(store, payload) {
  const type = payload.type || 'ai_delivery';
  const draftId = payload.draftId || null;
  if (draftId && store.inAppNotifications.some((n) => n.draftId === draftId && n.type === type)) {
    return store.inAppNotifications.find((n) => n.draftId === draftId && n.type === type);
  }
  const notif = {
    id: uid('notif'),
    type,
    title: payload.title || 'AI Response Ready',
    message: payload.message || 'Your CheckUpdate AI delivery is ready.',
    draftId,
    jobId: payload.jobId || null,
    meta: payload.meta || {},
    read: false,
    createdAt: new Date().toISOString(),
  };
  store.inAppNotifications.unshift(notif);
  store.inAppNotifications = store.inAppNotifications.slice(0, 300);
  return notif;
}
