import { CATEGORIES, config } from './config.js';
import { groqProvider } from './groqProvider.js';
import { discoverCategoryNews, scrapeArticle, fingerprint, findCorroboratingSources } from './discovery.js';
import { readStore, updateStore, uid, pushLog, recordUsage, addInAppNotification } from './store.js';
import { publishArticleToAppwrite } from './appwriteServer.js';
import { sendEditorialNotification, sendBatchEditorialNotification } from './email.js';
import { validateNewsCandidate, validatePublishableArticle, isValidCategory, ALLOWED_CATEGORIES } from './newsValidation.js';

const slugify = (text = '') => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 90);
const nowIso = () => new Date().toISOString();

const isSensitiveCategory = (category) => ['Politics', 'Society', 'BreakingNews'].includes(category);

function makeNotification(store, draft, type = 'draft_ready') {
  const n = {
    id: uid('ntf'),
    type,
    draftId: draft.id,
    headline: draft.headline,
    category: draft.category,
    status: 'pending',
    createdAt: nowIso(),
    message: `Draft ready for review: ${draft.headline}`,
  };
  store.notifications.unshift(n);
  store.notifications = store.notifications.slice(0, 300);
  return n;
}

async function aiTriage(candidate, scraped) {
  const system = `You are CheckUpdate AI triage assistant. Return JSON only.`;
  const user = `Evaluate this Nigerian news candidate for CheckUpdate.
Return JSON with keys: relevant (boolean), importance (1-10), freshness (1-10), category (one of ${CATEGORIES.map(c=>c.id).join(', ')}), reason (string), sensitive (boolean), duplicateLikely (boolean).

Candidate:
Title: ${candidate.title}
Source: ${candidate.source}
Published: ${candidate.publishedAt || ''}
Snippet: ${candidate.snippet || ''}
Scraped title: ${scraped.title || ''}
Scraped description: ${scraped.description || ''}
Scraped content: ${(scraped.content || '').slice(0, 2500)}`;

  const result = await groqProvider.chatJSON({ system, user, temperature: 0.1, maxTokens: 500 });
  return result;
}

async function aiVerifyAndWrite(candidate, scraped, categoryId, corroborating = []) {
  const system = `You are CheckUpdate AI, an evidence-driven Nigerian newsroom assistant. You must not invent facts, quotes, or sources. Write original content. Return JSON only.`;

  const sourcesBlock = (corroborating || []).length
    ? (corroborating).map((s, i) => `[Source ${i + 1}] ${s.source || 'Unknown'} — ${s.title}\nURL: ${s.url}\nPublished: ${s.publishedAt || 'unknown'}\nEvidence: ${(s.content || s.description || '').slice(0, 1500)}`).join('\n\n')
    : 'No independent corroborating sources were found.';

  const user = `Create a verification-backed news draft for CheckUpdate. You are given a primary source AND independent corroborating sources from other publishers. Cross-check the claims across ALL sources before assigning a verification status.

Category: ${categoryId}
Candidate title: ${candidate.title}
Candidate URL: ${candidate.url}
Source: ${candidate.source}
Published: ${candidate.publishedAt || ''}
Snippet: ${candidate.snippet || ''}
Primary scraped content:
${(scraped.content || '').slice(0, 5000)}

INDEPENDENT CORROBORATING SOURCES:
${sourcesBlock}

Return JSON with this exact shape:
{
  "verificationStatus": "corroborated|partially_verified|unverified|disputed|false_or_misleading",
  "verificationReason": "string",
  "keyFacts": [{"claim":"string","status":"supported|uncertain|contradicted","evidence":"string"}],
  "unresolvedIssues": ["string"],
  "sensitive": boolean,
  "headline": "string",
  "summary": "string",
  "slug": "kebab-case-string",
  "contentHtml": "<p>...</p>",
  "tags": ["string"],
  "imageBrief": "string",
  "seoDescription": "string",
  "qualityPassed": boolean,
  "qualityNotes": ["string"]
}

Verification rules:
- Set verificationStatus to "corroborated" ONLY when two or more independent sources agree on the key claims.
- If only the primary source supports the story, set "unverified" or "partially_verified" and qualityPassed false.
- If sources conflict, set "disputed" and describe the conflict in verificationReason and unresolvedIssues.
- Label each keyFact status as supported (multiple sources), uncertain (one source), or contradicted (conflicting sources).
- Never fabricate sources, quotes, or claims. Use only the provided source material.
- Original writing only; no copying publisher text.
- For sensitive topics (politics, crime, allegations), be conservative.
- contentHtml should be clean semantic HTML paragraphs/lists, no scripts.`;

  return groqProvider.chatJSON({ system, user, temperature: 0.2, maxTokens: 2400 });
}

function normalizeDraft(parsed, candidate, categoryId, scraped, model, jobId, corroborating = []) {
  const status = String(parsed.verificationStatus || 'unverified').toLowerCase();
  const allowed = ['corroborated','partially_verified','unverified','disputed','false_or_misleading'];
  const verificationStatus = allowed.includes(status) ? status : 'unverified';
  const headline = String(parsed.headline || candidate.title || 'Untitled Draft').trim().slice(0, 180);
  const summary = String(parsed.summary || scraped.description || candidate.snippet || '').trim().slice(0, 400);
  const contentHtml = String(parsed.contentHtml || '').trim();
  const slug = slugify(parsed.slug || headline) || slugify(candidate.title) || `draft-${Date.now()}`;
  const qualityPassed = Boolean(parsed.qualityPassed) && contentHtml.length > 120 && ['corroborated','partially_verified'].includes(verificationStatus);

  return {
    id: uid('draft'),
    jobId,
    sourceDiscoveryId: candidate.discoveryId || null,
    storyKey: candidate.urlKey || fingerprint(candidate.title),
    category: CATEGORIES.some(c => c.id === parsed.category) ? parsed.category : categoryId,
    headline,
    slug,
    summary,
    contentHtml,
    tags: Array.isArray(parsed.tags) ? parsed.tags.filter(Boolean).slice(0, 10) : [],
    seoDescription: String(parsed.seoDescription || summary).slice(0, 180),
    imageBrief: String(parsed.imageBrief || '').slice(0, 300),
    imageUrl: null,
    imageFileId: null,
    status: qualityPassed ? 'pending_review' : 'needs_investigation',
    verification: {
      status: verificationStatus,
      reason: String(parsed.verificationReason || '').slice(0, 1000),
      keyFacts: Array.isArray(parsed.keyFacts) ? parsed.keyFacts.slice(0, 12) : [],
      unresolvedIssues: Array.isArray(parsed.unresolvedIssues) ? parsed.unresolvedIssues.slice(0, 12) : [],
      sensitive: Boolean(parsed.sensitive) || isSensitiveCategory(categoryId),
      sources: [
        {
          title: candidate.title,
          url: candidate.url,
          source: candidate.source,
          publishedAt: candidate.publishedAt || null,
          scrapedAt: nowIso(),
          primary: true,
        },
        ...(corroborating || []).slice(0, 6).map((s) => ({
          title: s.title,
          url: s.url,
          source: s.source || 'Corroborating source',
          publishedAt: s.publishedAt || null,
          scrapedAt: nowIso(),
          primary: false,
        })),
      ],
    },
    quality: {
      passed: qualityPassed,
      notes: Array.isArray(parsed.qualityNotes) ? parsed.qualityNotes.slice(0, 12) : [],
    },
    ai: { model, generatedAt: nowIso() },
    createdAt: nowIso(),
    updatedAt: nowIso(),
    approvedAt: null,
    approvedBy: null,
    publishedAt: null,
    publishedArticleId: null,
  };
}

export async function runResearchCycle({ trigger = 'manual', categories = null } = {}) {
  const jobId = uid('job');
  const startedAt = nowIso();
  const selectedCategories = (categories && categories.length ? categories : CATEGORIES.map(c => c.id))
    .filter((id) => CATEGORIES.some(c => c.id === id));

  await updateStore((store) => {
    store.jobs.unshift({ id: jobId, trigger, status: 'running', startedAt, selectedCategories, stats: {} });
    store.jobs = store.jobs.slice(0, 200);
    pushLog(store, 'info', 'Research cycle started', { jobId, trigger, categories: selectedCategories });
    return store;
  });

  const stats = { discovered: 0, duplicates: 0, triaged: 0, corroborated: 0, drafted: 0, pendingReview: 0, investigations: 0, errors: 0 };
  // Collect the drafts produced this cycle; a single batch email is sent at the end.
  const cycleDrafts = [];

  try {
    for (const categoryId of selectedCategories) {
      let candidates = [];
      try {
        candidates = await discoverCategoryNews(categoryId, { maxItems: 5 });
      } catch (err) {
        stats.errors++;
        await updateStore((store) => { pushLog(store, 'error', `Discovery failed for ${categoryId}`, { jobId, error: err.message }); return store; });
        continue;
      }

      for (const candidate of candidates) {
        stats.discovered++;
        const discoveryId = uid('disc');
        candidate.discoveryId = discoveryId;

        let shouldSkip = false;
        await updateStore((store) => {
          const urlKey = candidate.urlKey;
          const titleHash = candidate.titleHash;
          const seenUrl = urlKey && store.seen.urls[urlKey];
          const seenTitle = titleHash && store.seen.titleHashes[titleHash];
          if (seenUrl || seenTitle) {
            stats.duplicates++;
            shouldSkip = true;
            return store;
          }
          store.discoveries.unshift({ id: discoveryId, jobId, categoryId, ...candidate, status: 'discovered', createdAt: nowIso() });
          store.discoveries = store.discoveries.slice(0, 1000);
          if (urlKey) store.seen.urls[urlKey] = nowIso();
          if (titleHash) store.seen.titleHashes[titleHash] = nowIso();
          return store;
        });
        if (shouldSkip) continue;

        try {
          const preValidation = validateNewsCandidate(candidate, categoryId);
          const hardErrors = preValidation.errors.filter((e) => e !== 'missing_or_invalid_publication_date');
          if (hardErrors.length > 0) {
            stats.errors += 0;
            await updateStore((store) => {
              const d = store.discoveries.find(x => x.id === discoveryId);
              if (d) { d.status = 'filtered'; d.filterErrors = preValidation.errors; }
              pushLog(store, 'info', 'Candidate filtered by validation', { jobId, title: candidate.title, errors: preValidation.errors, nigeriaScore: preValidation.nigeriaScore });
              return store;
            });
            continue;
          }

          const scraped = await scrapeArticle(candidate.url);
          const triage = await aiTriage(candidate, scraped.ok ? scraped : {});
          recordUsageInStore(jobId, 'triage', triage);
          stats.triaged++;
          const t = triage.parsed || {};
          if (t.relevant === false || (Number(t.importance || 0) < 5 && Number(t.freshness || 0) < 6)) {
            await updateStore((store) => {
              const d = store.discoveries.find(x => x.id === discoveryId);
              if (d) d.status = 'skipped_low_value';
              pushLog(store, 'info', 'Candidate skipped by triage', { jobId, title: candidate.title, reason: t.reason });
              return store;
            });
            continue;
          }

          // Investigate across independent sources before AI verification.
          let corroborating = [];
          try {
            corroborating = await findCorroboratingSources(candidate, { maxSources: 4 });
            if (corroborating.length) stats.corroborated++;
          } catch (corrErr) {
            await updateStore((s) => { pushLog(s, 'warn', 'Corroboration lookup failed', { jobId, title: candidate.title, error: corrErr.message }); return s; });
          }

          const written = await aiVerifyAndWrite(candidate, scraped.ok ? scraped : {}, categoryId, corroborating);
          recordUsageInStore(jobId, 'verify_write', written);
          const draft = normalizeDraft(written.parsed || {}, candidate, categoryId, scraped.ok ? scraped : {}, written.model, jobId, corroborating);
          cycleDrafts.push(draft);
          stats.drafted++;
          if (draft.status === 'pending_review') stats.pendingReview++; else stats.investigations++;

          await updateStore((store) => {
            store.drafts.unshift(draft);
            store.drafts = store.drafts.slice(0, 500);
            const d = store.discoveries.find(x => x.id === discoveryId);
            if (d) { d.status = draft.status; d.draftId = draft.id; }
            // Notify editors for BOTH review-ready and investigation-needed drafts.
            // Single-source verification (the common RSS case) routes drafts to
            // needs_investigation; without notifying on that status, editors
            // would never learn about newly generated drafts via email/in-app.
            const isInquiry = draft.status === 'needs_investigation';
            const notifType = isInquiry ? 'needs_investigation' : 'draft_ready';
            makeNotification(store, draft, notifType);
            addInAppNotification(store, {
              type: 'ai_delivery',
              title: isInquiry ? 'AI Draft Needs Investigation' : 'AI Response Ready',
              message: isInquiry
                ? `A new ${draft.category} draft needs investigation: ${draft.headline}`
                : `A new ${draft.category} draft is ready for review: ${draft.headline}`,
              draftId: draft.id,
              jobId,
              meta: { status: draft.status, category: draft.category, verification: draft.verification?.status },
            });
            pushLog(store, 'info', 'Draft created', { jobId, draftId: draft.id, status: draft.status, headline: draft.headline, model: draft.ai.model });
            return store;
          });

          // Per-draft emails are replaced with a single batch email sent at
          // the end of the cycle (5–10 drafts per email).
        } catch (err) {
          stats.errors++;
          await updateStore((store) => {
            const d = store.discoveries.find(x => x.id === discoveryId);
            if (d) { d.status = 'error'; d.error = err.message; }
            pushLog(store, 'error', 'Candidate processing failed', { jobId, title: candidate.title, error: err.message, code: err.code, errors: err.errors?.slice?.(0,5) });
            return store;
          });
        }
      }
    }

    // Send a single batch email containing up to 10 drafts from this cycle.
    if (cycleDrafts.length > 0) {
      for (let i = 0; i < cycleDrafts.length; i += 10) {
        const batch = cycleDrafts.slice(i, i + 10);
        try {
          const mail = await sendBatchEditorialNotification({ drafts: batch, batchIndex: i / 10 + 1, jobId });
          await updateStore((s) => {
            pushLog(s, mail.ok ? 'info' : 'warn', mail.ok ? 'Batch editorial email sent' : 'Batch email skipped/failed', { jobId, count: batch.length, ...mail });
            return s;
          });
        } catch (mailErr) {
          await updateStore((s) => { pushLog(s, 'warn', 'Batch email failed', { jobId, count: batch.length, error: mailErr.message }); return s; });
        }
      }
    }

    await updateStore((store) => {
      const job = store.jobs.find(j => j.id === jobId);
      if (job) { job.status = 'completed'; job.completedAt = nowIso(); job.stats = stats; }
      pushLog(store, 'info', 'Research cycle completed', { jobId, stats });
      return store;
    });
  } catch (err) {
    stats.errors++;
    await updateStore((store) => {
      const job = store.jobs.find(j => j.id === jobId);
      if (job) { job.status = 'failed'; job.completedAt = nowIso(); job.error = err.message; job.stats = stats; }
      pushLog(store, 'error', 'Research cycle failed', { jobId, error: err.message });
      return store;
    });
  }

  return { jobId, stats };
}

async function recordUsageInStore(jobId, stage, result) {
  await updateStore((store) => {
    recordUsage(store, { jobId, stage, model: result?.model, usage: result?.usage || null, ok: !!result?.ok });
    return store;
  });
}

export async function getAgentOverview() {
  const store = await readStore();
  const drafts = store.drafts || [];
  const pending = drafts.filter(d => d.status === 'pending_review');
  const investigations = drafts.filter(d => d.status === 'needs_investigation');
  const approved = drafts.filter(d => d.status === 'approved');
  const published = drafts.filter(d => d.status === 'published');
  const inApp = store.inAppNotifications || [];
  return {
    settings: store.settings,
    stats: {
      jobs: store.jobs.length,
      discoveries: store.discoveries.length,
      drafts: drafts.length,
      pendingReview: pending.length,
      investigations: investigations.length,
      approved: approved.length,
      published: published.length,
      notifications: store.notifications.length,
      inAppUnread: inApp.filter((n) => !n.read).length,
      inAppNotifications: inApp.length,
    },
    latestJob: store.jobs[0] || null,
    drafts: drafts.slice(0, 50),
    jobs: store.jobs.slice(0, 20),
    notifications: store.notifications.slice(0, 30),
    inAppNotifications: inApp.slice(0, 50),
    logs: store.logs.slice(0, 100),
  };
}
export async function getDraft(draftId) {
  const store = await readStore();
  return store.drafts.find((d) => d.id === draftId) || null;
}

export async function updateDraft(draftId, patch = {}) {
  return updateStore((store) => {
    const draft = store.drafts.find((d) => d.id === draftId);
    if (!draft) throw Object.assign(new Error('Draft not found'), { code: 'NOT_FOUND' });
    if (['published'].includes(draft.status)) throw Object.assign(new Error('Published draft cannot be edited'), { code: 'INVALID_STATE' });

    const allowed = ['headline','slug','summary','contentHtml','category','tags','seoDescription','imageBrief','imageUrl','imageFileId','author','applyLink'];
    for (const k of allowed) {
      if (k in patch) draft[k] = k === 'slug' ? slugify(patch[k]) : patch[k];
    }
    if (patch.status === 'changes_requested') {
      draft.status = 'changes_requested';
    }
    draft.updatedAt = nowIso();
    draft.approvalInvalidated = true;
    pushLog(store, 'info', 'Draft updated', { draftId, status: draft.status });
    return store;
  });
}

export async function requestChanges(draftId, notes = '', reviewer = 'admin') {
  return updateStore((store) => {
    const draft = store.drafts.find((d) => d.id === draftId);
    if (!draft) throw Object.assign(new Error('Draft not found'), { code: 'NOT_FOUND' });
    draft.status = 'changes_requested';
    draft.reviewNotes = notes;
    draft.updatedAt = nowIso();
    store.reviews.unshift({ id: uid('rev'), draftId, decision: 'changes_requested', notes, reviewer, at: nowIso() });
    pushLog(store, 'info', 'Changes requested for draft', { draftId, reviewer });
    return store;
  });
}

export async function rejectDraft(draftId, notes = '', reviewer = 'admin') {
  return updateStore((store) => {
    const draft = store.drafts.find((d) => d.id === draftId);
    if (!draft) throw Object.assign(new Error('Draft not found'), { code: 'NOT_FOUND' });
    draft.status = 'rejected';
    draft.reviewNotes = notes;
    draft.updatedAt = nowIso();
    store.reviews.unshift({ id: uid('rev'), draftId, decision: 'rejected', notes, reviewer, at: nowIso() });
    pushLog(store, 'info', 'Draft rejected', { draftId, reviewer });
    return store;
  });
}

export async function approveDraft(draftId, reviewer = 'admin') {
  return updateStore((store) => {
    const draft = store.drafts.find((d) => d.id === draftId);
    if (!draft) throw Object.assign(new Error('Draft not found'), { code: 'NOT_FOUND' });
    if (!draft.imageUrl) throw Object.assign(new Error('Image required before approval'), { code: 'IMAGE_REQUIRED' });
    if (!['pending_review','changes_requested','approved','needs_investigation'].includes(draft.status)) {
      throw Object.assign(new Error('Draft not in approvable state'), { code: 'INVALID_STATE' });
    }
    draft.status = 'approved';
    draft.approvedAt = nowIso();
    draft.approvedBy = reviewer;
    draft.approvalInvalidated = false;
    draft.updatedAt = nowIso();
    store.reviews.unshift({ id: uid('rev'), draftId, decision: 'approved', reviewer, at: nowIso() });
    pushLog(store, 'info', 'Draft approved', { draftId, reviewer });
    return store;
  });
}

export async function publishDraft(draftId, reviewer = 'admin') {
  const store = await readStore();
  const draft = store.drafts.find((d) => d.id === draftId);
  if (!draft) throw Object.assign(new Error('Draft not found'), { code: 'NOT_FOUND' });
  if (draft.status !== 'approved') throw Object.assign(new Error('Draft must be approved before publishing'), { code: 'NOT_APPROVED' });
  if (!draft.imageUrl) throw Object.assign(new Error('Image required before publishing'), { code: 'IMAGE_REQUIRED' });
  if (draft.approvalInvalidated) throw Object.assign(new Error('Draft changed after approval; re-approval required'), { code: 'APPROVAL_INVALIDATED' });

  const validation = validatePublishableArticle(
    { ...draft, title: draft.headline, content: draft.contentHtml, image: draft.imageUrl },
    store.drafts.filter((d) => d.status === 'published' && d.id !== draftId)
  );
  if (!validation.ok) {
    throw Object.assign(new Error(`Publish validation failed: ${validation.errors.join(', ')}`), { code: 'VALIDATION_FAILED', errors: validation.errors });
  }

  const article = await publishArticleToAppwrite({ ...draft, author: draft.author || 'CheckUpdate AI Desk' });

  await updateStore((s) => {
    const d = s.drafts.find((x) => x.id === draftId);
    if (!d) return s;
    d.status = 'published';
    d.publishedAt = nowIso();
    d.publishedBy = reviewer;
    d.publishedArticleId = article?.$id || null;
    d.updatedAt = nowIso();
    s.reviews.unshift({ id: uid('rev'), draftId, decision: 'published', reviewer, at: nowIso(), articleId: article?.$id || null });
    addInAppNotification(s, {
      type: 'ai_published',
      title: 'AI Article Published',
      message: `"${d.headline}" was published successfully.`,
      draftId,
      jobId: d.jobId,
      meta: { articleId: article?.$id || null, reviewer },
    });
    pushLog(s, 'info', 'Draft published to Appwrite', { draftId, reviewer, articleId: article?.$id || null });
    return s;
  });

  return { ok: true, articleId: article?.$id || null };
}

export async function updateSettings(patch = {}) {
  return updateStore((store) => {
    store.settings = { ...store.settings, ...patch, updatedAt: nowIso() };
    pushLog(store, 'info', 'AI settings updated', { patch: { ...patch, GROQ_API_KEY: undefined } });
    return store;
  });
}
