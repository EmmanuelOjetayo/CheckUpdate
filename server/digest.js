import { CATEGORIES, config } from './config.js';
import { groqProvider } from './groqProvider.js';
import { discoverCategoryNews, scrapeArticle, findCorroboratingSources, isSameEvent, fingerprint } from './discovery.js';
import { readStore, updateStore, uid, pushLog, recordUsage } from './store.js';
import { validateNewsCandidate } from './newsValidation.js';
import { sendVerifiedDigestEmail } from './email.js';

/**
 * Consolidated verified-news digest workflow.
 *
 * STRICT ORDER: DISCOVERY → INDIVIDUAL VERIFICATION → FILTERING →
 * BATCH COMPILATION → SINGLE EMAIL DELIVERY → EXECUTION REPORT.
 *
 * NON-NEGOTIABLE: one discovery cycle produces exactly ONE email containing
 * every VERIFIED article from every processed frontend category.
 */

let digestCycleRunning = false;
export const isDigestCycleRunning = () => digestCycleRunning;

const nowIso = () => new Date().toISOString();

// A stable key for scheduled cycles prevents duplicate emails if the scheduler
 // (or an external monitor) accidentally fires twice in the same interval window.
export function buildCycleId(trigger = 'schedule', at = Date.now()) {
  if (String(trigger) !== 'schedule') return `cyc_manual_${uid('m')}`;
  const windowMs = Math.max(1, config.intervalMinutes) * 60 * 1000;
  const bucket = Math.floor(at / windowMs) * windowMs;
  return `cyc_sched_${new Date(bucket).toISOString()}`;
}

const DEFAULT_DEPS = {
  discover: discoverCategoryNews,
  scrape: scrapeArticle,
  corroborate: findCorroboratingSources,
  verify: aiVerifyDigestArticle,
  send: sendVerifiedDigestEmail,
  readStore,
  updateStore,
  generateId: () => uid('step'),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
};

// ── STAGE 1 helpers: discovery + cross-source duplicate removal ────────────────
export function dedupeCandidates(candidates = [], threshold = config.digest.sameEventThreshold) {
  const kept = [];
  const duplicates = [];
  const seenUrls = new Set();
  const seenTitles = new Set();

  for (const c of candidates) {
    const url = String(c.url || '').trim().toLowerCase().replace(/\/$/, '');
    const titleKey = fingerprint(c.title || '');
    const sameUrl = url && seenUrls.has(url);
    const sameTitle = seenTitles.has(titleKey);
    const sameEvent = kept.some((k) => isSameEvent(k, c));
    if (sameUrl || sameTitle || sameEvent) {
      duplicates.push({ title: c.title, url: c.url, reason: sameUrl ? 'duplicate_url' : sameTitle ? 'duplicate_title' : 'same_event' });
      continue;
    }
    if (url) seenUrls.add(url);
    seenTitles.add(titleKey);
    kept.push(c);
  }
  void threshold; // threshold is applied inside isSameEvent via config
  return { kept, duplicates };
}

// ── STAGE 2: verification-only AI assessment (no content generation) ──────────
export async function aiVerifyDigestArticle(candidate, scraped, categoryId, corroborating = []) {
  const system = `You are CheckUpdate AI's fact-checking desk. You ASSESS evidence only. You never write articles, never invent facts, and never approve unsupported claims. Return JSON only.`;
  const sources = (corroborating || []).length
    ? corroborating.map((s, i) => `[${i + 1}] ${s.source} — ${s.title}\nURL: ${s.url}\nPublished: ${s.publishedAt || 'unknown'}\nText: ${(s.content || s.description || '').slice(0, 1500)}`).join('\n\n')
    : 'No independent corroborating sources were found.';

  const user = `Assess this real news candidate for publication consideration.

Category: ${categoryId}
Headline: ${candidate.title}
Publisher: ${candidate.source}
Original URL: ${candidate.url}
Publication date: ${candidate.publishedAt || 'unknown'}
Publisher description: ${candidate.snippet || ''}
Primary source title: ${scraped.title || ''}
Primary source description: ${scraped.description || ''}
Primary source text (excerpt):
${(scraped.content || '').slice(0, 4000)}

INDEPENDENT SOURCES:
${sources}

Return JSON with this exact shape:
{
  "status": "VERIFIED|PENDING|REJECTED",
  "reason": "string — concise evidence-based rationale",
  "claims": [{"claim":"string","status":"supported|unsupported|conflicting","evidence":"string"}],
  "categoryMatches": boolean,
  "datePlausible": boolean,
  "sourceGenuine": boolean
}

Rules:
- VERIFIED only if the primary source genuinely reports the event AND at least one independent source corroborates the key claims.
- PENDING if evidence is insufficient or only the primary source exists (more evidence required).
- REJECTED if the story is fabricated, misleading, contradicted, unsupported, or mis-categorised.
- Do not invent names, dates, figures, quotes or sources. Use only the supplied material.
- Do not rewrite the story; assess it.`;

  return groqProvider.chatJSON({ system, user, temperature: 0.1, maxTokens: 1200 });
}

// Deterministic + AI classification into the three required statuses.
export function classifyArticle({ scraped, validation, corroborating, aiResult, recentDays = config.digest.recentDays }) {
  const ai = aiResult?.parsed || {};
  const reasons = [];

  if (!scraped?.ok) return reject('source_unreachable', 'Original source URL could not be opened');
  if ((scraped.content || '').length < config.digest.minContentChars) {
    reasons.push('insufficient_source_content');
  }
  if (!validation?.dateValid) reasons.push('missing_or_invalid_publication_date');
  else if (validation.publishedDaysAgo != null && validation.publishedDaysAgo > recentDays) reasons.push('not_recent');
  if (!validation?.categoryValid || validation?.categoryMismatch) reasons.push('category_mismatch');
  if (validation && !validation.nigeriaRelevant) reasons.push('not_relevant');

  if (reasons.length) return reject(reasons.join(','), `Failed deterministic checks: ${reasons.join(', ')}`);

  if (ai.status === 'REJECTED') return reject('ai_rejected', ai.reason || 'AI assessment rejected the story');
  if (ai.categoryMatches === false) return reject('category_mismatch', 'AI confirmed the story does not belong to its category');
  if (ai.sourceGenuine === false) return reject('source_not_genuine', 'AI found the source does not genuinely report the event');
  if (ai.datePlausible === false) return reject('date_not_plausible', 'AI found the publication date implausible');

  if (!Array.isArray(corroborating) || corroborating.length === 0) {
    return pending('no_independent_corroboration', 'Only the primary source was found; more evidence is required');
  }
  if (ai.status === 'PENDING') return pending('ai_pending', ai.reason || 'AI requires more evidence');
  if (ai.status === 'VERIFIED') {
    return verify(ai.reason || 'Multiple independent sources support the key claims');
  }
  return pending('ai_status_unclear', 'AI did not return a decisive status');

  function verify(reason) { return { status: 'VERIFIED', reason, ai }; }
  function pending(reason, detail) { return { status: 'PENDING', reason: detail, code: reason, ai }; }
  function reject(code, detail) { return { status: 'REJECTED', reason: detail, code, ai }; }
}

// ── STAGE 3: compile one consolidated digest ───────────────────────────────────
export function compileDigest({ cycleId, trigger, articles = [], counts = {}, categoriesSearched = [], startedAt, completedAt }) {
  const verified = articles.filter((a) => a.verificationStatus === 'VERIFIED');
  const byCategory = CATEGORIES
    .filter((c) => categoriesSearched.includes(c.id))
    .map((c) => ({
      id: c.id,
      label: c.label,
      verified: verified.filter((a) => a.category === c.id),
    }));

  const coverage = byCategory.map((c) => ({
    category: c.id,
    label: c.label,
    verifiedCount: c.verified.length,
    hasVerifiedCoverage: c.verified.length > 0,
  }));

  return {
    cycleId,
    trigger,
    startedAt,
    completedAt: completedAt || nowIso(),
    title: `CheckUpdate AI — Verified Nigerian & Global News Digest — ${new Date(completedAt || Date.now()).toISOString().slice(0, 10)}`,
    categoriesSearched,
    coverage,
    byCategory,
    counts: {
      discovered: counts.discovered || 0,
      duplicatesRemoved: counts.duplicatesRemoved || 0,
      verified: verified.length,
      pending: articles.filter((a) => a.verificationStatus === 'PENDING').length,
      rejected: articles.filter((a) => a.verificationStatus === 'REJECTED').length,
      includedInEmail: verified.length,
      categoriesWithNoVerifiedCoverage: coverage.filter((c) => !c.hasVerifiedCoverage).map((c) => c.category),
    },
    // The digest contains ONLY verified articles; pending/rejected are counted
    // in the execution report but never included in the delivered digest.
    articles: verified.map((a) => ({
      id: a.id,
      headline: a.headline,
      category: a.category,
      publishedAt: a.publishedAt,
      summary: a.summary,
      source: a.source,
      url: a.url,
      image: a.image || '',
      verificationStatus: a.verificationStatus,
      verificationReason: a.verificationReason,
      sources: a.sources || [],
    })),
  };
}

// ── Main workflow ──────────────────────────────────────────────────────────────
export async function runVerifiedDigestCycle({ trigger = 'schedule', categories = null, at = Date.now(), deps = {} } = {}) {
  if (digestCycleRunning) return { skipped: true, reason: 'digest_cycle_already_running' };
  digestCycleRunning = true;

  const d = { ...DEFAULT_DEPS, ...deps };
  const cycleId = buildCycleId(trigger, at);
  const startedAt = new Date(at).toISOString();
  const categoriesToSearch = (categories && categories.length ? categories : CATEGORIES.map((c) => c.id))
    .filter((id) => CATEGORIES.some((c) => c.id === id));

  const runRecord = {
    cycleId,
    trigger,
    status: 'discovering',
    startedAt,
    categoriesSearched: categoriesToSearch,
    counts: {},
    recipients: [],
    email: { sent: false, attempts: 0, status: 'not_attempted' },
    errors: [],
  };

  try {
    // Idempotency: same cycleId must never send twice.
    const existing = (await d.readStore()).digestRuns?.find((r) => r.cycleId === cycleId);
    if (existing) {
      if (existing.email?.sent || existing.status === 'completed') {
        return { skipped: true, reason: 'duplicate_cycle', cycleId, digestRun: existing };
      }
      if (existing.digest && !existing.email?.sent) {
        // A prior cycle completed discovery/verification but email failed —
        // retry delivery WITHOUT repeating discovery.
        return retryDigestEmail(cycleId, { deps: d });
      }
    }

    await d.updateStore((store) => {
      store.digestRuns = store.digestRuns || [];
      store.digestRuns.unshift({ ...runRecord });
      store.digestRuns = store.digestRuns.slice(0, 100);
      pushLog(store, 'info', 'Digest cycle started', { cycleId, trigger, categories: categoriesToSearch });
      return store;
    });

    // ── STAGE 1: DISCOVERY (every frontend category) ──────────────────────────
    const rawCandidates = [];
    for (const categoryId of categoriesToSearch) {
      try {
        const items = await d.discover(categoryId, { maxItems: config.digest.itemsPerCategory });
        for (const item of items || []) rawCandidates.push({ ...item, categoryId, discoveredFor: categoryId });
      } catch (err) {
        await d.updateStore((s) => {
          const r = s.digestRuns.find((x) => x.cycleId === cycleId);
          if (r) r.errors.push({ stage: 'discovery', category: categoryId, message: err.message });
          pushLog(s, 'warn', 'Digest discovery failed for category', { cycleId, category: categoryId, error: err.message });
          return s;
        });
      }
    }

    // Cross-source duplicate removal (same event reported by different publishers).
    const { kept, duplicates } = dedupeCandidates(rawCandidates);

    await d.updateStore((s) => {
      const r = s.digestRuns.find((x) => x.cycleId === cycleId);
      if (r) {
        r.status = 'verifying';
        r.counts.discovered = rawCandidates.length;
        r.counts.duplicatesRemoved = duplicates.length;
        r.duplicates = duplicates.slice(0, 50);
      }
      for (const c of kept) {
        if (c.urlKey) s.seen.urls[c.urlKey] = nowIso();
        if (c.titleHash) s.seen.titleHashes[c.titleHash] = nowIso();
      }
      return s;
    });

    // ── STAGE 2: INDIVIDUAL VERIFICATION ──────────────────────────────────────
    const articles = [];
    for (const candidate of kept) {
      const id = d.generateId('article');
      try {
        const scraped = await d.scrape(candidate.url);
        const validation = validateNewsCandidate(candidate, candidate.categoryId);
        const publishedDaysAgo = validation.dateValid && candidate.publishedAt
          ? (Date.now() - new Date(candidate.publishedAt).getTime()) / 86400000
          : null;
        validation.publishedDaysAgo = publishedDaysAgo;
        validation.categoryMismatch = Boolean(candidate.categoryId && validation.category && validation.category !== candidate.categoryId);

        let corroborating = [];
        if (scraped.ok) {
          try { corroborating = await d.corroborate(candidate, { maxSources: 4 }); } catch { corroborating = []; }
        }

        let aiResult = { parsed: {} };
        if (scraped.ok && validation.dateValid && !validation.categoryMismatch && validation.nigeriaRelevant) {
          aiResult = await d.verify(candidate, scraped, candidate.categoryId, corroborating);
          await d.updateStore((s) => {
            recordUsage(s, { cycleId, stage: 'digest_verify', model: aiResult?.model, usage: aiResult?.usage || null, ok: !!aiResult?.ok });
            return s;
          });
        }

        const outcome = classifyArticle({ scraped, validation, corroborating, aiResult });
        articles.push({
          id,
          category: candidate.categoryId,
          headline: String(scraped.title || candidate.title || '').trim().slice(0, 180),
          publishedAt: candidate.publishedAt || null,
          // Factual summary from the publisher's own description/snippet only.
          summary: String(scraped.description || candidate.snippet || '').trim().slice(0, 500),
          source: candidate.source || 'Publisher',
          url: candidate.url,
          image: scraped.ok ? (scraped.image || '') : '',
          verificationStatus: outcome.status,
          verificationReason: outcome.reason,
          verificationCode: outcome.code || null,
          sources: [
            { title: candidate.title, url: candidate.url, source: candidate.source, publishedAt: candidate.publishedAt || null, primary: true },
            ...corroborating.slice(0, 6).map((s) => ({ title: s.title, url: s.url, source: s.source, publishedAt: s.publishedAt || null, primary: false })),
          ],
          claims: Array.isArray(aiResult?.parsed?.claims) ? aiResult.parsed.claims.slice(0, 12) : [],
        });
      } catch (err) {
        articles.push({
          id,
          category: candidate.categoryId,
          headline: candidate.title,
          publishedAt: candidate.publishedAt || null,
          summary: candidate.snippet || '',
          source: candidate.source || 'Publisher',
          url: candidate.url,
          image: '',
          verificationStatus: 'REJECTED',
          verificationReason: `Verification error: ${err.message}`,
          verificationCode: 'verification_error',
          sources: [],
          claims: [],
        });
      }
    }

    // ── STAGE 3: FILTER + BATCH COMPILATION ───────────────────────────────────
    const digest = compileDigest({
      cycleId,
      trigger,
      articles,
      counts: { discovered: rawCandidates.length, duplicatesRemoved: duplicates.length },
      categoriesSearched: categoriesToSearch,
      startedAt,
    });

    await d.updateStore((s) => {
      const r = s.digestRuns.find((x) => x.cycleId === cycleId);
      if (r) {
        r.status = 'compiled';
        r.counts = digest.counts;
        r.digest = digest;
        r.articles = articles;
      }
      return s;
    });

    // ── STAGE 4: SINGLE EMAIL DELIVERY ────────────────────────────────────────
    const delivery = await deliverDigest(cycleId, { deps: d, digest });

    // ── STAGE 5: EXECUTION REPORT ──────────────────────────────────────────────
    const completedAt = nowIso();
    await d.updateStore((s) => {
      const r = s.digestRuns.find((x) => x.cycleId === cycleId);
      if (r) {
        r.status = delivery.ok ? 'completed' : 'email_failed';
        r.completedAt = completedAt;
        r.counts = digest.counts;
        r.recipients = delivery.recipients || [];
        r.email = delivery.email;
        if (!delivery.ok && delivery.error) r.errors.push({ stage: 'email', message: delivery.error });
      }
      pushLog(s, delivery.ok ? 'info' : 'warn', delivery.ok ? 'Verified digest email sent' : 'Verified digest email failed', {
        cycleId,
        verified: digest.counts.verified,
        recipients: delivery.recipients,
        error: delivery.error,
      });
      return s;
    });

    return {
      ok: delivery.ok,
      cycleId,
      counts: digest.counts,
      categoriesSearched: categoriesToSearch,
      email: delivery.email,
      recipients: delivery.recipients,
      error: delivery.error || null,
    };
  } catch (err) {
    await d.updateStore((s) => {
      const r = s.digestRuns.find((x) => x.cycleId === cycleId);
      if (r) {
        r.status = 'failed';
        r.completedAt = nowIso();
        r.errors.push({ stage: 'cycle', message: err.message });
      }
      pushLog(s, 'error', 'Digest cycle failed', { cycleId, error: err.message });
      return s;
    });
    return { ok: false, cycleId, error: err.message };
  } finally {
    digestCycleRunning = false;
  }
}

async function deliverDigest(cycleId, { deps, digest }) {
  if (digest.counts.includedInEmail === 0) {
    return { ok: false, skipped: true, reason: 'no_verified_articles', email: { sent: false, status: 'skipped', attempts: 0 }, recipients: [] };
  }

  // Recipients always come from the existing application configuration.
  const recipients = config.email.recipients.slice();

  let lastError = null;
  const retries = Math.max(1, config.digest.emailRetries);
  for (let attempt = 1; attempt <= retries; attempt++) {
    // Re-check idempotency immediately before each attempt.
    const store = await deps.readStore();
    const run = store.digestRuns?.find((r) => r.cycleId === cycleId);
    if (run?.email?.sent) {
      return { ok: true, email: run.email, recipients: run.recipients || recipients, alreadySent: true };
    }
    try {
      const result = await deps.send({ digest });
      if (result?.ok) {
        await deps.updateStore((s) => {
          const r = s.digestRuns.find((x) => x.cycleId === cycleId);
          if (r) {
            r.email = { sent: true, status: 'sent', attempts: attempt, provider: result.provider || 'unknown', sentAt: nowIso() };
            r.recipients = result.recipients || recipients;
          }
          return s;
        });
        return { ok: true, email: { sent: true, status: 'sent', attempts: attempt, provider: result.provider || 'unknown' }, recipients: result.recipients || recipients };
      }
      if (result?.skipped) {
        return { ok: false, skipped: true, reason: result.reason, email: { sent: false, status: 'skipped', attempts: attempt }, recipients };
      }
      lastError = result?.error || 'Email provider returned failure';
    } catch (err) {
      lastError = err.message;
    }
    await deps.updateStore((s) => {
      const r = s.digestRuns.find((x) => x.cycleId === cycleId);
      if (r) r.email = { sent: false, status: 'failed', attempts: attempt, error: lastError };
      return s;
    });
    if (attempt < retries) await deps.sleep(1000 * attempt);
  }
  return { ok: false, error: lastError || 'Email delivery failed', email: { sent: false, status: 'failed', attempts: retries }, recipients };
}

// Retry delivery of an already-compiled digest without re-running discovery.
export async function retryDigestEmail(cycleId, { deps = {} } = {}) {
  const d = { ...DEFAULT_DEPS, ...deps };
  const store = await d.readStore();
  const run = store.digestRuns?.find((r) => r.cycleId === cycleId);
  if (!run) return { ok: false, error: 'CYCLE_NOT_FOUND' };
  if (run.email?.sent) return { ok: true, skipped: true, reason: 'already_sent', cycleId };
  if (!run.digest) return { ok: false, error: 'DIGEST_NOT_COMPILED' };

  const delivery = await deliverDigest(cycleId, { deps: d, digest: run.digest });
  await d.updateStore((s) => {
    const r = s.digestRuns.find((x) => x.cycleId === cycleId);
    if (r) {
      r.status = delivery.ok ? 'completed' : 'email_failed';
      r.email = delivery.email;
      r.recipients = delivery.recipients || [];
      if (!delivery.ok && delivery.error) r.errors.push({ stage: 'email_retry', message: delivery.error });
    }
    return s;
  });
  return { ...delivery, cycleId };
}

export async function getDigestRuns(limit = 20) {
  const store = await readStore();
  return (store.digestRuns || []).slice(0, limit);
}

// Exposed for tests: dependency defaults (without invoking live services).
export const digestDependencies = DEFAULT_DEPS;
