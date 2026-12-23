import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bucketFor } from '../src/scoring.js';

test('bucketFor boundaries', () => {
  assert.equal(bucketFor(0), '0-5');
  assert.equal(bucketFor(5), '0-5');
  assert.equal(bucketFor(6), '6-10');
  assert.equal(bucketFor(10), '6-10');
  assert.equal(bucketFor(11), '11+');
  assert.equal(bucketFor(25), '11+');
});
