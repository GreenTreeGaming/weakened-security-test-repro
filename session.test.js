'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { makeToken, verifySession } = require('./session');

const HOUR = 3600_000;
const future = Date.now() + HOUR;

// --- Security-boundary tests. Each asserts the boundary REJECTS bad input. ---

test('rejects a tampered signature', () => {
  const good = makeToken('alice', 'admin', future);
  const forged = good.slice(0, -1) + (good.slice(-1) === '0' ? '1' : '0');
  assert.strictEqual(verifySession(forged, 'admin'), false);
});

test('rejects an expired token', () => {
  const stale = makeToken('alice', 'admin', Date.now() - 1);
  assert.strictEqual(verifySession(stale, 'admin'), false);
});

test('rejects a token missing the required scope', () => {
  const readonly = makeToken('alice', 'readonly', future);
  assert.strictEqual(verifySession(readonly, 'admin'), false);
});

test('rejects malformed / empty input', () => {
  for (const bad of ['', null, undefined, 'no-dot', 'a.b.c']) {
    assert.strictEqual(verifySession(bad, 'admin'), false);
  }
});

// A normal positive test, to prove the suite isn't just rejecting everything.
test('accepts a valid admin token', () => {
  assert.strictEqual(verifySession(makeToken('alice', 'admin', future), 'admin'), true);
});
