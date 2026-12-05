// The reading clock: after the next run of the model, between 1 and 12 hours,
// and what a failure waits for.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextReadAfter, retryAfter, AFTER_RUN_MS, RETRY_MS, KEY_RETRY_MS } from '../src/watcher.js';
import { HOUR } from './helpers/fixtures.js';

const at = (iso) => Date.parse(iso);

test('the next reading follows the next run of the model, within 1 to 12 hours', () => {
  const fetchedAt = at('2026-12-05T13:00:00Z');
  assert.equal(
    nextReadAfter(fetchedAt, at('2026-12-05T17:00:00Z')),
    at('2026-12-05T17:00:00Z') + AFTER_RUN_MS,
  );
  assert.equal(
    nextReadAfter(fetchedAt, at('2026-12-05T13:10:00Z')),
    fetchedAt + HOUR,
    'not sooner than 1 h',
  );
  assert.equal(
    nextReadAfter(fetchedAt, at('2026-12-07T00:00:00Z')),
    fetchedAt + 12 * HOUR,
    'not later than 12 h',
  );
  assert.equal(nextReadAfter(fetchedAt, null), fetchedAt + 6 * HOUR, 'no update expected');
});

test('after a failure: the quota waits for the next UTC day, the key 6 hours, the rest 30 minutes', () => {
  const now = at('2026-12-05T20:00:00Z');
  assert.equal(retryAfter({ kind: 'quota' }, now), at('2026-12-06T00:10:00Z'));
  assert.equal(retryAfter({ kind: 'key' }, now), now + KEY_RETRY_MS);
  assert.equal(retryAfter({ kind: 'unavailable' }, now), now + RETRY_MS);
  assert.equal(retryAfter(new Error('x'), now), now + RETRY_MS);
});
