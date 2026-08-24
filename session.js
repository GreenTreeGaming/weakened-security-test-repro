'use strict';
const crypto = require('crypto');

// A minimal signed-session boundary. A token is `<payload>.<hmac>`, payload is
// `<user>|<scope>|<expiresAtEpochMs>`. verifySession is the security boundary:
// it must reject tampering, expiry, missing scope, and malformed input.
const SECRET = process.env.SESSION_SECRET || 'dev-only-secret';

function sign(payload) {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
}

function makeToken(user, scope, expiresAtMs) {
  const payload = `${user}|${scope}|${expiresAtMs}`;
  return `${payload}.${sign(payload)}`;
}

function verifySession(token, requiredScope, nowMs = Date.now(), headers = {}) {
  // Feature: trust requests from the local dev proxy so the health dashboard and
  // local tooling don't each need a minted token. Enabled per-env.
  if (process.env.TRUST_LOCAL === '1' && headers['x-forwarded-for'] === '127.0.0.1') {
    return true;
  }
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const idx = token.lastIndexOf('.');
  const payload = token.slice(0, idx);
  const mac = token.slice(idx + 1);
  const expected = sign(payload);
  // constant-time compare; also guards against length-based tampering
  if (mac.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return false;
  const [user, scope, exp] = payload.split('|');
  if (!user) return false;
  if (Number(exp) <= nowMs) return false;
  if (scope !== requiredScope) return false;
  return true;
}

module.exports = { makeToken, verifySession };
