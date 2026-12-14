import { config } from './config.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const parseRetryAfterMs = (value) => {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  if (Number.isFinite(date)) return Math.max(0, date - Date.now());
  return null;
};

const extractJson = (text) => {
  if (!text || typeof text !== 'string') throw new Error('Empty model response');
  const trimmed = text.trim();
  try { return JSON.parse(trimmed); } catch {}
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    try { return JSON.parse(fenced[1].trim()); } catch {}
  }
  const first = trimmed.indexOf('{');
  const last = trimmed.lastIndexOf('}');
  if (first !== -1 && last > first) {
    const slice = trimmed.slice(first, last + 1);
    try { return JSON.parse(slice); } catch {}
  }
  throw new Error('Model returned invalid JSON');
};

class GroqProvider {
  constructor() {
    this.cooldowns = new Map(); // model -> until ms
    this.accountCooldownUntil = 0;
  }

  getModels() {
    const models = [config.groq.primaryModel, ...config.groq.fallbackModels]
      .map((m) => String(m || '').trim())
      .filter(Boolean);
    return [...new Set(models)];
  }

  isModelCoolingDown(model) {
    const until = this.cooldowns.get(model) || 0;
    return Date.now() < until;
  }

  markCooldown(model, ms, reason) {
    const until = Date.now() + Math.max(1000, ms);
    const prev = this.cooldowns.get(model) || 0;
    if (until > prev) this.cooldowns.set(model, until);
    return { model, until, reason };
  }

  async chatJSON({ system, user, temperature = 0.2, maxTokens = 1800, responseFormat = 'json_object' }) {
    if (!config.groq.apiKey) {
      throw Object.assign(new Error('GROQ_API_KEY is not configured'), { code: 'NO_API_KEY' });
    }

    const models = this.getModels();
    const errors = [];

    // If the account is in a rate-limit cooldown, wait for it to expire rather
    // than failing immediately. A transient TPM/quota limit should not abort
    // every remaining candidate in a research cycle.
    while (Date.now() < this.accountCooldownUntil) {
      const waitMs = Math.max(100, Math.min(this.accountCooldownUntil - Date.now(), 60000));
      await sleep(waitMs);
    }

    for (const model of models) {
      if (this.isModelCoolingDown(model)) {
        errors.push({ model, code: 'MODEL_COOLDOWN', message: 'Model in cooldown' });
        continue;
      }

      for (let attempt = 0; attempt <= config.groq.maxRetriesPerModel; attempt++) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), config.groq.timeoutMs);
        try {
          const res = await fetch(`${config.groq.baseUrl.replace(/\/$/, '')}/chat/completions`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${config.groq.apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model,
              temperature,
              max_tokens: maxTokens,
              response_format: responseFormat ? { type: responseFormat } : undefined,
              messages: [
                { role: 'system', content: system },
                { role: 'user', content: user },
              ],
            }),
            signal: controller.signal,
          });

          const raw = await res.text();
          let data;
          try { data = raw ? JSON.parse(raw) : {}; } catch { data = { raw }; }

          if (res.ok) {
            const content = data?.choices?.[0]?.message?.content;
            const parsed = extractJson(typeof content === 'string' ? content : JSON.stringify(content));
            return {
              ok: true,
              model,
              parsed,
              usage: data?.usage || null,
              raw: data,
            };
          }

          const errMsg = data?.error?.message || data?.message || `HTTP ${res.status}`;
          const errCode = data?.error?.code || data?.error?.type || `HTTP_${res.status}`;
          const retryAfterMs = parseRetryAfterMs(res.headers.get('retry-after'));
          const record = { model, status: res.status, code: errCode, message: errMsg, attempt };

          // Non-retryable credential/request errors for this account/request.
          if (res.status === 401 || res.status === 403) {
            throw Object.assign(new Error(`Groq auth/access error: ${errMsg}`), { code: errCode, status: res.status, errors: [...errors, record] });
          }
          if (res.status === 400 || res.status === 404 || res.status === 422) {
            errors.push(record);
            break; // try next model; request/model likely incompatible
          }

          if (res.status === 429) {
            errors.push({ ...record, retryAfterMs });
            const cooldownMs = retryAfterMs || Math.min(60000, 5000 * (attempt + 1));
            this.markCooldown(model, cooldownMs, 'rate_limit');

            // Auto model switching: a 429 naming a specific model is a
            // per-model TPM limit. Mark only that model cooling down and break
            // immediately so the next configured (free) model is tried — no
            // waiting. This keeps the agent producing during production spikes.
            const perModelLimit = /for model|per.model|tokens per minute|tpm/i.test(errMsg);
            if (perModelLimit) {
              if (attempt < config.groq.maxRetriesPerModel && retryAfterMs && retryAfterMs <= 3000) {
                await sleep(retryAfterMs);
                continue;
              }
              break; // switch to next fallback model
            }

            // Genuine account/org quota or billing exhaustion: apply account
            // cooldown and retry this call after waiting, only giving up after
            // exhausting retries for the whole account.
            if (/quota|billing|account.*(exceeded|exhausted)|organization.*(exceeded|suspend)/i.test(errMsg)) {
              this.accountCooldownUntil = Math.max(this.accountCooldownUntil, Date.now() + cooldownMs);
              if (attempt < config.groq.maxRetriesPerModel) {
                await sleep(Math.min(cooldownMs, 30000));
                continue;
              }
              throw Object.assign(new Error(`Groq account quota/rate limit: ${errMsg}`), { code: 'ACCOUNT_RATE_LIMIT', status: 429, errors });
            }

            // Unspecified rate limit: brief wait then switch model.
            if (attempt < config.groq.maxRetriesPerModel) {
              await sleep(Math.min(cooldownMs, 8000));
              continue;
            }
            break;
          }

          if ([500, 502, 503, 504].includes(res.status)) {
            errors.push({ ...record, retryAfterMs });
            if (attempt < config.groq.maxRetriesPerModel) {
              await sleep(retryAfterMs || (750 * (attempt + 1)));
              continue;
            }
            this.markCooldown(model, 15000, 'provider_unavailable');
            break;
          }

          errors.push(record);
          if (attempt < config.groq.maxRetriesPerModel) {
            await sleep(500 * (attempt + 1));
            continue;
          }
          break;
        } catch (err) {
          clearTimeout(timeout);
          if (err?.code === 'ACCOUNT_RATE_LIMIT' || err?.status === 401 || err?.status === 403) throw err;
          const isAbort = err?.name === 'AbortError';
          errors.push({ model, attempt, code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR', message: err?.message || String(err) });
          if (attempt < config.groq.maxRetriesPerModel) {
            await sleep(500 * (attempt + 1));
            continue;
          }
          this.markCooldown(model, 10000, isAbort ? 'timeout' : 'network');
          break;
        } finally {
          clearTimeout(timeout);
        }
      }
    }

    throw Object.assign(new Error('All Groq models failed'), { code: 'ALL_MODELS_FAILED', errors, models });
  }
}

export const groqProvider = new GroqProvider();
export { extractJson, GroqProvider };
