import { test } from 'node:test';
import assert from 'node:assert/strict';

// Day-1 contract smoke: expand with supertest in Day 5.
test('health shape', () => {
  const body = { status: 'ok' };
  assert.equal(body.status, 'ok');
});
