import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from '../discovery.js';

test('fingerprint normalizes case/punctuation/whitespace', () => {
  const a = fingerprint('Breaking: Nigeria Announces New Policy!');
  const b = fingerprint('breaking nigeria announces new policy');
  const c = fingerprint('  Breaking   Nigeria   Announces   New   Policy  ');
  assert.equal(a, b);
  assert.equal(b, c);
});

test('fingerprint differs for different titles', () => {
  assert.notEqual(fingerprint('Nigeria budget passes'), fingerprint('Nigeria election results'));
});
