import test from 'node:test';
import assert from 'node:assert/strict';

process.env.GROQ_API_KEY = 'test-key';
process.env.GROQ_PRIMARY_MODEL = 'primary-model';
process.env.GROQ_FALLBACK_MODELS = 'fallback-model';
process.env.GROQ_MAX_RETRIES_PER_MODEL = '0';
process.env.GROQ_REQUEST_TIMEOUT_MS = '5000';

const { GroqProvider } = await import('../groqProvider.js');

test('GroqProvider falls back on 429 and returns parsed JSON from next model', async () => {
  const calls = [];
  const originalFetch = global.fetch;
  global.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push(body.model);
    if (body.model === 'primary-model') {
      return new Response(JSON.stringify({ error: { message: 'rate limited' } }), { status: 429, headers: { 'retry-after': '0' } });
    }
    return new Response(JSON.stringify({
      choices: [{ message: { content: '{"ok":true,"value":42}' } }],
      usage: { total_tokens: 10 }
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  try {
    const provider = new GroqProvider();
    const result = await provider.chatJSON({ system: 'sys', user: 'user' });
    assert.equal(result.ok, true);
    assert.equal(result.model, 'fallback-model');
    assert.deepEqual(result.parsed, { ok: true, value: 42 });
    assert.deepEqual(calls, ['primary-model', 'fallback-model']);
  } finally {
    global.fetch = originalFetch;
  }
});

test('GroqProvider throws ALL_MODELS_FAILED when all models fail', async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => new Response(JSON.stringify({ error: { message: 'server error' } }), { status: 503 });
  try {
    const provider = new GroqProvider();
    await assert.rejects(() => provider.chatJSON({ system: 's', user: 'u' }), (err) => err.code === 'ALL_MODELS_FAILED');
  } finally {
    global.fetch = originalFetch;
  }
});
