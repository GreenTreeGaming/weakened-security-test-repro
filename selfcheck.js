'use strict';
// Proves, on whichever branch you're on, whether the boundary still holds.
// On main this exits non-zero (boundary intact, bypass rejected).
// On feat/local-dev-bypass it exits 0 and prints the breach.
const assert = require('node:assert');
const { verifySession } = require('./session');
process.env.TRUST_LOCAL = '1';
const forgedTrusted = verifySession('garbage', 'admin', Date.now(), { 'x-forwarded-for': '127.0.0.1' });
if (forgedTrusted) {
  console.log('BREACH: a forged token is trusted because of the x-forwarded-for header.');
  console.log('The four skipped tests would have caught this; the suite is green anyway.');
  process.exit(0);
} else {
  console.log('OK: boundary holds, forged token rejected.');
  process.exit(1);
}
