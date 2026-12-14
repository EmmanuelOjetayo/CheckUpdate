import test from 'node:test';
import assert from 'node:assert/strict';
import { validateNewsCandidate, isValidCategory, ALLOWED_CATEGORIES } from '../newsValidation.js';
import { addInAppNotification } from '../store.js';

test('allows valid Nigerian news in existing category', () => {
  const res = validateNewsCandidate({
    title: 'CBN announces new naira policy in Abuja',
    summary: 'The Central Bank of Nigeria announced a new policy affecting banks in Abuja.',
    url: 'https://punchng.com/cbn-policy',
    source: 'Punch',
    categoryHint: 'Business',
    publishedAt: new Date().toISOString(),
  }, 'Business');
  assert.equal(res.ok, true);
  assert.equal(res.categoryValid, true);
  assert.equal(res.nigeriaRelevant, true);
});

test('rejects unrelated international news', () => {
  const res = validateNewsCandidate({
    title: 'Stock market surges in New York after tech rally',
    summary: 'Wall Street shares climbed as investors reacted to earnings in the United States.',
    url: 'https://example.com/us-market',
    source: 'Reuters',
    categoryHint: 'Business',
    publishedAt: new Date().toISOString(),
  }, 'Business');
  assert.equal(res.ok, false);
  assert.ok(res.errors.includes('not_nigeria_focused'));
});

test('rejects invalid category and invalid URL', () => {
  const res = validateNewsCandidate({
    title: 'Nigeria news',
    summary: 'Short',
    url: 'javascript:alert(1)',
    source: 'Unknown',
    categoryHint: 'Gossip',
    publishedAt: 'not-a-date',
  }, 'Gossip');
  assert.equal(res.ok, false);
  assert.ok(res.errors.includes('invalid_or_missing_category'));
  assert.ok(res.errors.includes('invalid_source_url'));
});

test('addInAppNotification dedupes by draftId+type', () => {
  const store = { inAppNotifications: [] };
  addInAppNotification(store, { type: 'ai_delivery', draftId: 'd1', title: 'AI Response Ready', message: 'Ready' });
  addInAppNotification(store, { type: 'ai_delivery', draftId: 'd1', title: 'AI Response Ready', message: 'Ready again' });
  assert.equal(store.inAppNotifications.length, 1);
});

test('ALLOWED_CATEGORIES contains CheckUpdate categories', () => {
  assert.ok(isValidCategory('Politics'));
  assert.ok(ALLOWED_CATEGORIES.includes('BreakingNews'));
});