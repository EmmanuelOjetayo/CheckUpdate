import nodemailer from 'nodemailer';
import { config } from './config.js';

const reviewUrl = (draftId) => `${config.frontendUrl}/admin?draft=${encodeURIComponent(draftId || '')}`;
const newsroomUrl = () => `${config.frontendUrl}/admin?tab=ai-newsroom`;

function canSendSMTP() {
  const { host, user, pass } = config.email.smtp;
  return !!(config.email.enabled && host && user && pass && config.email.from && config.email.recipients.length);
}

function canSendBrevo() {
  return !!(config.email.enabled && process.env.BREVO_API_KEY && config.email.from && config.email.recipients.length);
}

// Sends one email containing 5–10 AI-generated drafts for editorial review.
// Each item links directly to that draft in the admin review page.
export async function sendBatchEditorialNotification({ drafts = [], batchIndex = 1, jobId = '' } = {}) {
  const items = (drafts || []).slice(0, 10);
  if (items.length === 0) return { ok: false, skipped: true, reason: 'No drafts in batch' };

  const pending = items.filter((d) => d.status === 'pending_review').length;
  const inquiry = items.length - pending;
  const subject = `[CheckUpdate AI] Batch ${batchIndex}: ${items.length} stories ready for editorial review`;

  const text = [
    'CheckUpdate AI — Editorial Review Batch',
    `Batch: ${batchIndex} | Stories: ${items.length} | Ready for review: ${pending} | Need investigation: ${inquiry}`,
    `Job: ${jobId}`,
    '',
    ...items.flatMap((d, i) => [
      `${i + 1}. ${d.headline}`,
      `   Category: ${d.category} | Verification: ${d.verification?.status || 'unknown'} | Status: ${d.status}`,
      `   Summary: ${d.summary || ''}`,
      `   Source: ${(d.verification?.sources || []).map((s) => s.source || s.url).join(', ')}`,
      `   Proposed image: ${d.imageUrl || 'Not yet uploaded'}`,
      `   Review: ${reviewUrl(d.id)}`,
      '',
    ]),
    `Open the AI Newsroom: ${newsroomUrl()}`,
    '',
    'Human review required. AI cannot publish automatically.',
  ].join('\n');

  const itemsHtml = items.map((d, i) => {
    const statusLabel = d.status === 'needs_investigation' ? 'Needs investigation' : 'Ready for review';
    const statusColor = d.status === 'needs_investigation' ? '#b45309' : '#15803d';
    const sources = (d.verification?.sources || []).slice(0, 3)
      .map((s) => `<a href="${escapeAttr(s.url)}" style="color:#2563eb">${escapeHtml(s.source || 'Source')}</a>`).join(', ');
    const image = d.imageUrl
      ? `<img src="${escapeAttr(d.imageUrl)}" alt="Proposed image" style="max-width:100%;height:auto;border-radius:8px;margin:8px 0;max-height:180px;object-fit:cover">`
      : '<p style="color:#999;font-size:12px">Proposed image: not yet uploaded</p>';
    return `
      <div style="border:1px solid #eee;border-radius:12px;padding:16px;margin:12px 0">
        <p style="margin:0 0 6px;font-size:11px;color:${statusColor};font-weight:700;text-transform:uppercase">${i + 1}. ${statusLabel} · ${escapeHtml(d.category || '')} · Verification: ${escapeHtml(d.verification?.status || 'unknown')}</p>
        <h3 style="margin:0 0 8px;font-size:18px;color:#111">${escapeHtml(d.headline || '')}</h3>
        ${image}
        <p style="margin:0 0 8px;color:#555;font-size:14px">${escapeHtml(d.summary || '')}</p>
        <p style="margin:0 0 8px;color:#777;font-size:12px">Sources: ${sources || '—'}</p>
        <p style="margin:0 0 8px;color:#777;font-size:12px">Image brief: ${escapeHtml(d.imageBrief || '—')}</p>
        <a href="${escapeAttr(reviewUrl(d.id))}" style="display:inline-block;background:#c83232;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700;font-size:12px">Review &amp; Decide</a>
      </div>`;
  }).join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:720px;margin:0 auto;padding:24px;color:#111">
      <h2 style="margin:0 0 6px;color:#c83232">CheckUpdate AI</h2>
      <p style="margin:0 0 16px;color:#555">Editorial review batch ${batchIndex} — ${items.length} AI-generated stories (${pending} ready, ${inquiry} need investigation).</p>
      ${itemsHtml}
      <p style="margin-top:20px"><a href="${escapeAttr(newsroomUrl())}" style="color:#c83232;font-weight:700">Open AI Newsroom →</a></p>
      <p style="margin-top:20px;color:#666;font-size:12px">Human review required. Use each "Review &amp; Decide" link to approve or reject. AI cannot publish automatically.</p>
    </div>`;

  if (canSendBrevo()) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'content-type': 'application/json',
        'api-key': process.env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: parseSender(config.email.from),
        to: config.email.recipients.map((email) => ({ email })),
        subject,
        textContent: text,
        htmlContent: html,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Brevo batch email failed: ${res.status} ${body}`);
    }
    return { ok: true, provider: 'brevo', count: items.length };
  }

  if (canSendSMTP()) {
    const transporter = nodemailer.createTransport({
      host: config.email.smtp.host,
      port: config.email.smtp.port,
      secure: Number(config.email.smtp.port) === 465,
      auth: { user: config.email.smtp.user, pass: config.email.smtp.pass },
    });
    await transporter.sendMail({
      from: config.email.from,
      to: config.email.recipients.join(','),
      subject,
      text,
      html,
    });
    return { ok: true, provider: 'smtp', count: items.length };
  }

  return { ok: false, skipped: true, reason: 'Email not configured' };
}

// ONE consolidated email for ONE discovery cycle: every VERIFIED article from
// every processed category, grouped by category, with a coverage summary.
export async function sendVerifiedDigestEmail({ digest = {} } = {}) {
  const articles = (digest.articles || []).filter((a) => a.verificationStatus === 'VERIFIED');
  if (articles.length === 0) return { ok: false, skipped: true, reason: 'no_verified_articles' };

  const recipients = config.email.recipients.slice();
  const subject = digest.title || `CheckUpdate AI — Verified Nigerian & Global News Digest — ${new Date().toISOString().slice(0, 10)}`;
  const counts = digest.counts || {};
  const coverage = digest.coverage || [];
  const groups = digest.byCategory && digest.byCategory.length
    ? digest.byCategory
    : coverage.map((c) => ({ ...c, verified: articles.filter((a) => a.category === c.category) }));

  const summaryLine = `Discovered: ${counts.discovered || 0} | Duplicates removed: ${counts.duplicatesRemoved || 0} | Verified: ${counts.verified ?? articles.length} | Pending: ${counts.pending || 0} | Rejected: ${counts.rejected || 0}`;

  const coverageLines = coverage.map((c) => `${c.label || c.category}: ${c.verifiedCount} verified${c.hasVerifiedCoverage ? '' : ' (no verified coverage)'}`);

  const text = [
    subject,
    `Cycle: ${digest.cycleId || ''}`,
    summaryLine,
    '',
    'CATEGORY COVERAGE',
    ...coverageLines,
    '',
    ...groups.flatMap((g) => [
      `=== ${g.label || g.category} ===`,
      ...(g.verified || []).flatMap((a, i) => [
        `${i + 1}. ${a.headline}`,
        `   Category: ${a.category} | Published: ${a.publishedAt || 'unknown'}`,
        `   Publisher: ${a.source}`,
        `   Source: ${a.url}`,
        `   Summary: ${a.summary || ''}`,
        `   Verification: ${a.verificationStatus} — ${a.verificationReason || ''}`,
        `   Image: ${a.image || 'Not available'}`,
        '',
      ]),
    ]),
    `Open AI Newsroom: ${newsroomUrl()}`,
    '',
    'This is a review digest. AI cannot publish automatically; human approval is required.',
  ].join('\n');

  const groupHtml = groups.map((g) => {
    const items = (g.verified || []).length
      ? (g.verified).map((a, i) => {
        const image = a.image
          ? `<img src="${escapeAttr(a.image)}" alt="Story image" style="max-width:100%;height:auto;border-radius:8px;margin:8px 0;max-height:200px;object-fit:cover">`
          : '';
        const extraSources = (a.sources || []).slice(1, 4)
          .map((s) => `<a href="${escapeAttr(s.url)}" style="color:#2563eb">${escapeHtml(s.source || 'Source')}</a>`).join(', ');
        return `
          <div style="border:1px solid #eee;border-radius:12px;padding:16px;margin:12px 0">
            <p style="margin:0 0 4px;font-size:10px;color:#15803d;font-weight:700;text-transform:uppercase">${i + 1}. VERIFIED · ${escapeHtml(a.category || '')}</p>
            <h3 style="margin:0 0 8px;font-size:18px;color:#111">${escapeHtml(a.headline || '')}</h3>
            ${image}
            <p style="margin:4px 0;color:#666;font-size:12px">Published: ${escapeHtml(a.publishedAt || 'unknown')} · Publisher: ${escapeHtml(a.source || '')}</p>
            <p style="margin:8px 0;color:#444;font-size:14px">${escapeHtml(a.summary || '')}</p>
            <p style="margin:8px 0;font-size:12px"><a href="${escapeAttr(a.url)}" style="color:#c83232;font-weight:700">Read original article →</a></p>
            ${extraSources ? `<p style="margin:4px 0;color:#777;font-size:11px">Corroborated by: ${extraSources}</p>` : ''}
            <p style="margin:4px 0;color:#777;font-size:11px">Verification: ${escapeHtml(a.verificationReason || 'Sufficient evidence')}</p>
          </div>`;
      }).join('')
      : '<p style="color:#999;font-size:13px">No verified coverage in this category for this cycle.</p>';
    return `
      <div style="margin:24px 0 8px;border-bottom:2px solid #c83232;padding-bottom:6px">
        <h2 style="margin:0;color:#c83232;font-size:16px;text-transform:uppercase;letter-spacing:1px">${escapeHtml(g.label || g.category || '')}</h2>
      </div>${items}`;
  }).join('');

  const coverageHtml = coverage.map((c) => `
    <li style="margin:4px 0;color:${c.hasVerifiedCoverage ? '#15803d' : '#999'}">
      ${escapeHtml(c.label || c.category)} — ${c.verifiedCount} verified${c.hasVerifiedCoverage ? '' : ' (no verified coverage)'}
    </li>`).join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:720px;margin:0 auto;padding:24px;color:#111">
      <h2 style="margin:0 0 4px;color:#c83232">CheckUpdate AI</h2>
      <h1 style="margin:0 0 12px;font-size:22px">Verified Nigerian &amp; Global News Digest</h1>
      <p style="margin:0 0 8px;color:#666;font-size:12px">${escapeHtml(subject)}</p>
      <p style="margin:0 0 12px;color:#444;font-size:13px">${escapeHtml(summaryLine)}</p>
      <div style="background:#f9f9f9;border-radius:10px;padding:12px 18px;margin-bottom:20px">
        <p style="margin:0 0 6px;font-size:11px;font-weight:700;text-transform:uppercase;color:#555">Category coverage</p>
        <ul style="margin:0;padding-left:18px;font-size:13px">${coverageHtml}</ul>
      </div>
      ${groupHtml}
      <p style="margin-top:24px"><a href="${escapeAttr(newsroomUrl())}" style="color:#c83232;font-weight:700">Open AI Newsroom →</a></p>
      <p style="margin-top:16px;color:#888;font-size:11px">This is a review digest. Human approval is required before publication. AI cannot publish automatically.</p>
    </div>`;

  if (canSendBrevo()) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'content-type': 'application/json',
        'api-key': process.env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: parseSender(config.email.from),
        to: recipients.map((email) => ({ email })),
        subject,
        textContent: text,
        htmlContent: html,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Brevo digest email failed: ${res.status} ${body}`);
    }
    return { ok: true, provider: 'brevo', recipients, count: articles.length, subject };
  }

  if (canSendSMTP()) {
    const transporter = nodemailer.createTransport({
      host: config.email.smtp.host,
      port: config.email.smtp.port,
      secure: Number(config.email.smtp.port) === 465,
      auth: { user: config.email.smtp.user, pass: config.email.smtp.pass },
    });
    await transporter.sendMail({ from: config.email.from, to: recipients.join(','), subject, text, html });
    return { ok: true, provider: 'smtp', recipients, count: articles.length, subject };
  }

  return { ok: false, skipped: true, reason: 'Email not configured' };
}

export async function sendEditorialNotification({ draft, type = 'draft_ready' }) {
  const subject = `[CheckUpdate AI] ${type.replaceAll('_', ' ')}: ${draft.headline}`;
  const text = [
    `CheckUpdate AI notification`,
    `Type: ${type}`,
    `Category: ${draft.category}`,
    `Status: ${draft.status}`,
    `Verification: ${draft.verification?.status || 'unknown'}`,
    '',
    draft.summary || '',
    '',
    'Sources:',
    ...(draft.verification?.sources || []).map((s) => `- ${s.source}: ${s.url}`),
    '',
    'Review in Admin Dashboard > AI Newsroom.',
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;padding:24px;color:#111">
      <h2 style="margin:0 0 8px;color:#c83232">CheckUpdate AI</h2>
      <p style="margin:0 0 16px;color:#555">Editorial draft notification (${type})</p>
      <p><b>Headline:</b> ${escapeHtml(draft.headline || '')}</p>
      <p><b>Category:</b> ${escapeHtml(draft.category || '')} &nbsp; <b>Verification:</b> ${escapeHtml(draft.verification?.status || '')}</p>
      <p><b>Summary:</b> ${escapeHtml(draft.summary || '')}</p>
      <p><b>Sources:</b></p>
      <ul>${(draft.verification?.sources || []).map((s) => `<li><a href="${escapeAttr(s.url)}">${escapeHtml(s.source || 'Source')}</a></li>`).join('')}</ul>
      <p style="margin-top:20px;color:#666;font-size:12px">Human review required. AI cannot publish automatically.</p>
    </div>`;

  if (canSendBrevo()) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'content-type': 'application/json',
        'api-key': process.env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: parseSender(config.email.from),
        to: config.email.recipients.map((email) => ({ email })),
        subject,
        textContent: text,
        htmlContent: html,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Brevo email failed: ${res.status} ${body}`);
    }
    return { ok: true, provider: 'brevo' };
  }

  if (canSendSMTP()) {
    const transporter = nodemailer.createTransport({
      host: config.email.smtp.host,
      port: config.email.smtp.port,
      secure: Number(config.email.smtp.port) === 465,
      auth: { user: config.email.smtp.user, pass: config.email.smtp.pass },
    });
    await transporter.sendMail({
      from: config.email.from,
      to: config.email.recipients.join(','),
      subject,
      text,
      html,
    });
    return { ok: true, provider: 'smtp' };
  }

  return { ok: false, skipped: true, reason: 'Email not configured' };
}

function parseSender(from) {
  const m = String(from).match(/^(.*)<([^>]+)>$/);
  if (m) return { name: m[1].trim().replace(/^"|"$/g, ''), email: m[2].trim() };
  return { email: String(from).trim() };
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}
function escapeAttr(str) { return escapeHtml(str).replace(/"/g, '&quot;'); }
