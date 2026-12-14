import test from 'node:test';
import assert from 'node:assert/strict';
import { dedupeCandidates, compileDigest, runVerifiedDigestCycle, retryDigestEmail } from '../digest.js';
import { isSameEvent } from '../discovery.js';

const FIXED_AT = Date.parse('2026-12-12T10:00:00.000Z');

function makeStore() {
  let mem = {
    settings: { researchEnabled: true, intervalMinutes: 300, categories: [] },
    jobs: [], discoveries: [], stories: [], drafts: [], reviews: [], notifications: [],
    inAppNotifications: [], digestRuns: [], logs: [], usage: [],
    seen: { urls: {}, titleHashes: {} },
  };
  return {
    readStore: async () => JSON.parse(JSON.stringify(mem)),
    updateStore: async (fn) => {
      const next = await fn(JSON.parse(JSON.stringify(mem)));
      mem = next || mem;
      return mem;
    },
    get: () => mem,
  };
}

const candidate = (category, title, n, corroborate = true) => ({
  title: `${title} in Nigeria ${n}`,
  url: `https://punchng.com/${category}-${n}`,
  source: 'Punch',
  publishedAt: new Date(Date.now() - 3600000).toISOString(),
  snippet: `A factual report about ${title} in Nigeria affecting residents and officials in Abuja.`,
  categoryHint: category,
  urlKey: `url-${category}-${n}`,
  titleHash: `hash-${category}-${n}`,
  __corroborate: corroborate,
});

const TOPICS = {
  BreakingNews: ['train derailment rescue operation', 'flood warning issued communities'],
  Politics: ['senate committee budget debate', 'governor cabinet reshuffle announced'],
  Business: ['bank interest rate decision', 'stock exchange trading surge'],
};
const topicFor = (category, n) => (TOPICS[category] || [`${category} general report`, `${category} economic update`])[n - 1];

function makeDeps(store, { sendImpl, discoverImpl, verifyImpl } = {}) {
  const calls = { discover: [], scrape: [], corroborate: [], verify: [], send: [] };
  const deps = {
    readStore: store.readStore,
    updateStore: store.updateStore,
    generateId: (p) => `${p}_test_${Math.random().toString(36).slice(2, 8)}`,
    sleep: async () => {},
    discover: async (category, opts) => {
      calls.discover.push(category);
      if (discoverImpl) return discoverImpl(category, opts);
      return [
        candidate(category, topicFor(category, 1), 1, true),
        candidate(category, topicFor(category, 2), 2, false),
      ];
    },
    scrape: async (url) => ({
      ok: true,
      title: url.split('/').pop().replace(/-/g, ' '),
      description: 'Publisher description of a genuine Nigerian news event in Abuja.',
      content: 'This is a genuine report published by the source about events in Nigeria. '.repeat(8),
      image: 'https://punchng.com/og-image.jpg',
    }),
    corroborate: async (c) => {
      calls.corroborate.push(c.url);
      if (!c.__corroborate) return [];
      return [{ title: `${c.title} - TheCable`, url: `https://thecable.ng/${c.urlKey}`, source: 'TheCable', publishedAt: c.publishedAt, content: 'Independent corroboration of the key claims.' }];
    },
    verify: async (c, scraped, categoryId, corr) => {
      calls.verify.push(c.url);
      if (verifyImpl) return verifyImpl(c, scraped, categoryId, corr);
      return { ok: true, model: 'fake-model', parsed: { status: 'VERIFIED', reason: 'Two independent sources agree', claims: [], categoryMatches: true, datePlausible: true, sourceGenuine: true } };
    },
    send: async ({ digest }) => {
      calls.send.push(digest);
      if (sendImpl) return sendImpl({ digest });
      return { ok: true, provider: 'fake', recipients: ['praisee827@gmail.com', 'ojetayopaul17@gmail.com'], count: digest.articles.length };
    },
  };
  return { deps, calls };
}

test('same-event detection matches different publishers covering one event', () => {
  const a = { title: 'Nigeria Lagos train derailment injures passengers in Lagos' };
  const b = { title: 'Nigeria Lagos train derailment injures commuters in Lagos' };
  const c = { title: 'Nigeria CBN raises interest rate to curb inflation nationwide' };
  assert.equal(isSameEvent(a, b), true);
  assert.equal(isSameEvent(a, c), false);
});

test('dedupeCandidates removes exact and same-event duplicates', () => {
  const items = [
    candidate('Politics', 'Nigeria senate passes new bill', 1),
    candidate('Politics', 'Nigeria senate passes new bill', 1), // duplicate URL+title
    { ...candidate('Politics', 'Nigeria senate passes new bill today', 2), url: 'https://thecable.ng/senate-bill' }, // same event
    candidate('Business', 'Nigeria CBN inflation report released', 3),
  ];
  const { kept, duplicates } = dedupeCandidates(items);
  assert.equal(kept.length, 2);
  assert.equal(duplicates.length, 2);
});

test('compileDigest contains ONLY verified articles and groups by category', () => {
  const articles = [
    { id: '1', category: 'Politics', verificationStatus: 'VERIFIED', headline: 'P1' },
    { id: '2', category: 'Politics', verificationStatus: 'PENDING', headline: 'P2' },
    { id: '3', category: 'Business', verificationStatus: 'VERIFIED', headline: 'B1' },
    { id: '4', category: 'Tech', verificationStatus: 'REJECTED', headline: 'T1' },
  ];
  const digest = compileDigest({
    cycleId: 'c1', trigger: 'manual', articles,
    counts: { discovered: 4, duplicatesRemoved: 0 },
    categoriesSearched: ['Politics', 'Business', 'Tech'], startedAt: new Date().toISOString(),
  });
  assert.equal(digest.articles.length, 2);
  assert.ok(digest.articles.every((a) => a.verificationStatus === 'VERIFIED'));
  assert.equal(digest.counts.pending, 1);
  assert.equal(digest.counts.rejected, 1);
  assert.equal(digest.counts.includedInEmail, 2);
  assert.equal(digest.byCategory.find((g) => g.id === 'Politics').verified.length, 1);
  assert.deepEqual(digest.counts.categoriesWithNoVerifiedCoverage, ['Tech']);
});

test('ONE cycle sends exactly ONE consolidated email with all verified articles from all categories', async () => {
  const store = makeStore();
  const { deps, calls } = makeDeps(store);
  const result = await runVerifiedDigestCycle({
    trigger: 'schedule', at: FIXED_AT,
    categories: ['BreakingNews', 'Politics', 'Business'],
    deps,
  });

  assert.equal(result.ok, true);
  assert.equal(calls.discover.length, 3, 'all three categories were searched');
  assert.equal(calls.send.length, 1, 'exactly one email was sent');
  const digest = calls.send[0];
  assert.equal(digest.articles.length, 3, 'all 3 verified articles are in the one digest');
  assert.equal(digest.counts.verified, 3);
  assert.equal(digest.counts.pending, 3);
  assert.equal(digest.counts.duplicatesRemoved, 0);
  assert.ok(digest.articles.every((a) => a.verificationStatus === 'VERIFIED'), 'no pending/rejected in digest');
  assert.deepEqual([...new Set(digest.articles.map((a) => a.category))].sort(), ['BreakingNews', 'Business', 'Politics']);
  assert.equal(digest.byCategory.length, 3, 'grouped by category');

  const run = store.get().digestRuns[0];
  assert.equal(run.status, 'completed');
  assert.equal(run.email.sent, true);
  assert.deepEqual(run.recipients, ['praisee827@gmail.com', 'ojetayopaul17@gmail.com']);
});

test('duplicate scheduled trigger never sends a second email', async () => {
  const store = makeStore();
  const { deps, calls } = makeDeps(store);
  const first = await runVerifiedDigestCycle({ trigger: 'schedule', at: FIXED_AT, categories: ['Tech'], deps });
  const second = await runVerifiedDigestCycle({ trigger: 'schedule', at: FIXED_AT, categories: ['Tech'], deps });
  assert.equal(first.ok, true);
  assert.equal(second.skipped, true);
  assert.equal(second.reason, 'duplicate_cycle');
  assert.equal(calls.send.length, 1, 'still exactly one email');
  assert.equal(calls.discover.length, 1, 'discovery was not repeated');
});

test('email failure retains digest and retry delivers without re-discovery', async () => {
  const store = makeStore();
  let shouldFail = true;
  const { deps, calls } = makeDeps(store, {
    sendImpl: () => shouldFail ? { ok: false, error: 'provider down' } : { ok: true, provider: 'fake', recipients: ['praisee827@gmail.com'], count: 1 },
  });
  const first = await runVerifiedDigestCycle({ trigger: 'manual', categories: ['Tech'], deps });
  assert.equal(first.ok, false);
  assert.equal(calls.send.length, 3, 'retries occurred (config default 3)');
  const run = store.get().digestRuns[0];
  assert.equal(run.status, 'email_failed');
  assert.ok(run.digest, 'completed digest retained');
  assert.equal(run.email.sent, false);

  shouldFail = false;
  const retry = await retryDigestEmail(run.cycleId, { deps });
  assert.equal(retry.ok, true);
  assert.equal(calls.discover.length, 1, 'no new discovery during retry');
  assert.equal(store.get().digestRuns[0].email.sent, true);
});

test('default cycle searches ALL 10 frontend categories', async () => {
  const store = makeStore();
  const { deps, calls } = makeDeps(store);
  await runVerifiedDigestCycle({ trigger: 'schedule', at: FIXED_AT, deps });
  assert.equal(calls.discover.length, 10, 'every frontend category was searched');
  assert.equal(store.get().digestRuns[0].categoriesSearched.length, 10);
  assert.equal(calls.send.length, 1, 'still only one consolidated email');
});

test('a category with no verified news is recorded and others continue', async () => {
  const store = makeStore();
  const { deps } = makeDeps(store, {
    verifyImpl: (c, s, category) => category === 'Business'
      ? { ok: true, parsed: { status: 'REJECTED', reason: 'unsupported', categoryMatches: true, datePlausible: true, sourceGenuine: true } }
      : { ok: true, parsed: { status: 'VERIFIED', reason: 'corroborated', categoryMatches: true, datePlausible: true, sourceGenuine: true } },
  });
  const result = await runVerifiedDigestCycle({ trigger: 'manual', categories: ['Politics', 'Business'], deps });
  assert.equal(result.ok, true);
  assert.ok(result.counts.categoriesWithNoVerifiedCoverage.includes('Business'));
  assert.ok(result.counts.rejected + result.counts.pending >= 2, 'non-verified stories are counted');
  assert.equal(result.counts.includedInEmail, result.counts.verified);
});
