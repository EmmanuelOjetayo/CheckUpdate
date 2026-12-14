import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import { config, CATEGORIES } from './config.js';
import { groqProvider } from './groqProvider.js';
import { readStore, updateStore, pushLog } from './store.js';
import {
  getAgentOverview, getDraft, updateDraft,
  requestChanges, rejectDraft, approveDraft, publishDraft, updateSettings
} from './agent.js';
import { runVerifiedDigestCycle, retryDigestEmail, isDigestCycleRunning, getDigestRuns } from './digest.js';

const app = express();
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    const allowed = config.frontendOrigins.map((o) => o.toLowerCase());
    if (allowed.includes(String(origin).toLowerCase())) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));

let cycleRunning = false;
let lastCycleAt = null;
let nextCycleAt = null;

async function verifyAdmin(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    const jwt = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const projectId = req.headers['x-appwrite-project'] || config.appwrite.projectId;
    const endpoint = config.appwrite.endpoint;
    if (!jwt) return res.status(401).json({ error: 'Missing Authorization Bearer JWT' });
    if (!projectId || !endpoint) return res.status(500).json({ error: 'Appwrite server config missing' });

    const resp = await fetch(`${endpoint.replace(/\/$/, '')}/account`, {
      headers: {
        'X-Appwrite-Project': projectId,
        'X-Appwrite-JWT': jwt,
      },
    });
    if (!resp.ok) return res.status(401).json({ error: 'Invalid or expired admin session' });
    const user = await resp.json();
    const email = String(user.email || '').toLowerCase();
    if (config.adminEmails.length > 0) {
      const allowed = config.adminEmails.map((e) => e.toLowerCase());
      if (!allowed.includes(email)) {
        return res.status(403).json({ error: 'Forbidden: admin email not allowed' });
      }
    }
    req.admin = { id: user.$id, email: user.email, name: user.name };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Auth verification failed', detail: err.message });
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'checkupdate-ai', time: new Date().toISOString(), cycleRunning, lastCycleAt, nextCycleAt });
});

app.get('/api/ping', (_req, res) => {
  res.status(200).json({ ok: true, pong: new Date().toISOString() });
});

app.get('/api/ai/categories', (_req, res) => res.json({ categories: CATEGORIES }));

app.use('/api/ai', verifyAdmin);

app.get('/api/ai/overview', async (_req, res) => {
  try {
    const overview = await getAgentOverview();
    res.json({ ...overview, runtime: { cycleRunning, lastCycleAt, nextCycleAt, intervalMinutes: config.intervalMinutes, timezone: config.timezone } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/ai/jobs/run', async (req, res) => {
  if (cycleRunning || isDigestCycleRunning()) return res.status(409).json({ error: 'Research cycle already running' });
  cycleRunning = true;
  try {
    // A failed delivery can be retried without repeating news discovery.
    if (req.body?.retryCycleId) {
      const result = await retryDigestEmail(req.body.retryCycleId);
      return res.json({ ok: !!result.ok, ...result });
    }
    const categories = Array.isArray(req.body?.categories) ? req.body.categories : null;
    const result = await runVerifiedDigestCycle({ trigger: 'manual', categories });
    lastCycleAt = new Date().toISOString();
    res.json({ ok: !!result.ok, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message, code: err.code, errors: err.errors });
  } finally { cycleRunning = false; }
});

// Execution reports for consolidated digest cycles (auth-protected via /api/ai).
app.get('/api/ai/digest/runs', async (_req, res) => {
  res.json({ runs: await getDigestRuns(20) });
});

app.get('/api/ai/drafts', async (_req, res) => {
  const store = await readStore();
  res.json({ drafts: store.drafts.slice(0, 100) });
});

app.get('/api/ai/drafts/:id', async (req, res) => {
  const draft = await getDraft(req.params.id);
  if (!draft) return res.status(404).json({ error: 'Draft not found' });
  res.json({ draft });
});

app.patch('/api/ai/drafts/:id', async (req, res) => {
  try {
    await updateDraft(req.params.id, req.body || {});
    const draft = await getDraft(req.params.id);
    res.json({ ok: true, draft });
  } catch (err) { res.status(400).json({ error: err.message, code: err.code }); }
});

app.post('/api/ai/drafts/:id/request-changes', async (req, res) => {
  try {
    await requestChanges(req.params.id, req.body?.notes || '', req.admin?.email || 'admin');
    res.json({ ok: true, draft: await getDraft(req.params.id) });
  } catch (err) { res.status(400).json({ error: err.message, code: err.code }); }
});

app.post('/api/ai/drafts/:id/reject', async (req, res) => {
  try {
    await rejectDraft(req.params.id, req.body?.notes || '', req.admin?.email || 'admin');
    res.json({ ok: true, draft: await getDraft(req.params.id) });
  } catch (err) { res.status(400).json({ error: err.message, code: err.code }); }
});

app.post('/api/ai/drafts/:id/approve', async (req, res) => {
  try {
    await approveDraft(req.params.id, req.admin?.email || 'admin');
    res.json({ ok: true, draft: await getDraft(req.params.id) });
  } catch (err) { res.status(400).json({ error: err.message, code: err.code }); }
});

app.post('/api/ai/drafts/:id/publish', async (req, res) => {
  try {
    const result = await publishDraft(req.params.id, req.admin?.email || 'admin');
    res.json({ ok: true, ...result, draft: await getDraft(req.params.id) });
  } catch (err) { res.status(400).json({ error: err.message, code: err.code }); }
});

app.get('/api/ai/settings', async (_req, res) => {
  const store = await readStore();
  res.json({ settings: store.settings, groq: { primaryModel: config.groq.primaryModel, fallbackModels: config.groq.fallbackModels, configured: !!config.groq.apiKey } });
});

app.patch('/api/ai/settings', async (req, res) => {
  try {
    const patch = {};
    if (typeof req.body?.researchEnabled === 'boolean') patch.researchEnabled = req.body.researchEnabled;
    if (Array.isArray(req.body?.categories)) patch.categories = req.body.categories.filter(id => CATEGORIES.some(c => c.id === id));
    await updateSettings(patch);
    const store = await readStore();
    res.json({ ok: true, settings: store.settings });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.get('/api/ai/in-app-notifications', async (_req, res) => {
  const store = await readStore();
  const items = (store.inAppNotifications || []).slice(0, 100);
  const unreadCount = items.filter((n) => !n.read).length;
  res.json({ notifications: items, unreadCount });
});

app.post('/api/ai/in-app-notifications/:id/read', async (req, res) => {
  try {
    await updateStore((store) => {
      const n = (store.inAppNotifications || []).find((x) => x.id === req.params.id);
      if (!n) throw Object.assign(new Error('Notification not found'), { code: 'NOT_FOUND' });
      n.read = true;
      n.readAt = new Date().toISOString();
      return store;
    });
    res.json({ ok: true });
  } catch (err) { res.status(400).json({ error: err.message, code: err.code }); }
});

app.post('/api/ai/in-app-notifications/read-all', async (_req, res) => {
  await updateStore((store) => {
    for (const n of store.inAppNotifications || []) { if (!n.read) { n.read = true; n.readAt = new Date().toISOString(); } }
    return store;
  });
  res.json({ ok: true });
});

async function scheduledCycle() {
  const store = await readStore();
  if (!store.settings.researchEnabled) return;
  if (cycleRunning || isDigestCycleRunning()) return;
  cycleRunning = true;
  try {
    // Always search every frontend category regardless of any filtered setting.
    await runVerifiedDigestCycle({ trigger: 'schedule' });
    lastCycleAt = new Date().toISOString();
  } catch (err) {
    await updateStore((s) => { pushLog(s, 'error', 'Scheduled digest cycle failed', { error: err.message }); return s; });
  } finally {
    cycleRunning = false;
  }
}

// Every 5 hours at minute 00 (Africa/Lagos): 00:00, 05:00, 10:00, 15:00, 20:00.
cron.schedule('0 */5 * * *', () => {
  scheduledCycle().catch(console.error);
}, { timezone: config.timezone });

nextCycleAt = 'Every 5 hours at :00 (Africa/Lagos)';
app.listen(config.port, () => {
  console.log(`CheckUpdate AI server running on http://localhost:${config.port}`);
  console.log(`Research enabled: ${config.researchEnabled} (runtime setting in store.json)`);
  if (config.keepAliveUrl) {
    setInterval(async () => {
      try {
        await fetch(config.keepAliveUrl, { method: 'GET' });
      } catch {}
    }, 14 * 60 * 1000);
    console.log('Keepalive pinger enabled to:', config.keepAliveUrl);
  } else {
    console.log('Tip: set KEEPALIVE_URL to this server public URL (and/or use UptimeRobot) to reduce Render sleep cold starts.');
  }
});
