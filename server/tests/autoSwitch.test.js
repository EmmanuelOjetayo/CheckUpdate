import test from 'node:test';
import assert from 'node:assert/strict';

process.env.GROQ_API_KEY = 'test-key';
process.env.GROQ_PRIMARY_MODEL = 'rate-limited-model';
process.env.GROQ_FALLBACK_MODELS = 'working-model';
process.env.GROQ_MAX_RETRIES_PER_MODEL = '0';
process.env.GROQ_REQUEST_TIMEOUT_MS = '5000';

const { GroqProvider } = await import('../groqProvider.js?autoswitch=' + Date.now());

test('auto-switches to next model on per-model 429 rate limit', async () => {
  const calls = [];
  const originalFetch = global.fetch;
  global.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push(body.model);
    if (body.model === 'rate-limited-model') {
      return new Response(JSON.stringify({ error: { message: 'Rate limit reached for model rate-limited-model on tokens per minute (TPM)' } }), { status: 429 });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), { status: 200 });
  };
  try {
    const p = new GroqProvider();
    const r = await p.chatJSON({ system: 's', user: 'u' });
    assert.equal(r.ok, true);
    assert.equal(r.model, 'working-model');
    assert.deepEqual(calls, ['rate-limited-model', 'working-model']);
  } finally {
    global.fetch = originalFetch;
  }
});
