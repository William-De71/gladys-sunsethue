// The Sunsethue client: the documented answer, the error codes seen live
// (201 "No API key", 202 "Invalid API key") and documented (204 quota), the
// key in a header, coordinates rounded to about 1 km.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSunsethueClient,
  errorOf,
  parseForecast,
  parseUsage,
  API_URL,
} from '../src/sunsethue-api.js';
import { FORECAST, PARIS, fakeFetch } from './helpers/fixtures.js';

test('reads the forecast: six events in order, model data or not', () => {
  const forecast = parseForecast(FORECAST);
  assert.equal(forecast.events.length, 6);
  assert.equal(forecast.run, Date.parse('2026-12-05T06:00:00Z'));
  assert.equal(forecast.nextUpdate, Date.parse('2026-12-05T17:00:00Z'));
  assert.deepEqual(forecast.grid, { lat: 49, lon: 2.25 });
  const [sunrise, sunset] = forecast.events;
  assert.deepEqual(
    [sunrise.type, sunrise.quality, sunrise.qualityText, sunrise.cloudCover, sunrise.modelData],
    ['sunrise', 0.31, 'Fair', 0.4, true],
  );
  assert.deepEqual(sunset.golden, {
    start: Date.parse('2026-12-05T15:38:00Z'),
    end: Date.parse('2026-12-05T16:07:00Z'),
  });
  const last = forecast.events[5];
  assert.deepEqual(
    [last.modelData, last.quality, last.qualityText, last.cloudCover],
    [false, null, null, null],
  );
  assert.ok(last.blue, 'the magic hours come without model data too');
});

test('a broken answer is unexpected; broken events are left out', () => {
  assert.throws(() => parseForecast({}), { kind: 'unexpected' });
  assert.throws(() => parseForecast(null), { kind: 'unexpected' });
  const forecast = parseForecast({
    data: [{ type: 'noon', time: '2026-12-05T12:00:00Z' }, { type: 'sunset' }, FORECAST.data[1]],
  });
  assert.equal(forecast.events.length, 1);
  assert.equal(forecast.nextUpdate, null);
});

test('error codes: key, quota, rejected, unavailable', () => {
  const body = (code, message) => JSON.stringify({ status: 400, code, message });
  assert.equal(errorOf(400, body(201, 'No API key')).kind, 'key');
  assert.equal(errorOf(400, body(202, 'Invalid API key')).kind, 'key');
  assert.equal(errorOf(400, body(204, 'Exceeded daily quota')).kind, 'quota');
  assert.equal(errorOf(400, body(203, 'Latitude out of bounds')).kind, 'rejected');
  assert.equal(errorOf(500, body(500, 'Server error')).kind, 'unavailable');
  assert.equal(errorOf(429, '').kind, 'unavailable');
  assert.equal(errorOf(502, '<html>').kind, 'unavailable');
});

test('the key goes in the x-api-key header, never in the URL; 2 decimals', async () => {
  const fetch = fakeFetch();
  const client = createSunsethueClient({ getKey: () => 'secret-key', fetch });
  await client.forecast(PARIS);
  const [call] = fetch.calls;
  assert.equal(call.url, `${API_URL}/forecast?latitude=48.86&longitude=2.35`);
  assert.equal(call.headers['x-api-key'], 'secret-key');
  assert.doesNotMatch(call.url, /secret-key/);
  assert.match(call.headers['User-Agent'], /gladys-sunsethue/);
});

test('no key: refused before any request', async () => {
  const fetch = fakeFetch();
  const client = createSunsethueClient({ getKey: () => '', fetch });
  await assert.rejects(client.forecast(PARIS), { kind: 'key', code: 201 });
  assert.equal(fetch.calls.length, 0);
});

test('a refused key, the network down', async () => {
  const refused = createSunsethueClient({
    getKey: () => 'bad',
    fetch: fakeFetch({ status: () => 400 }),
  });
  await assert.rejects(refused.forecast(PARIS), { kind: 'key', code: 202 });
  const down = createSunsethueClient({
    getKey: () => 'k',
    fetch: async () => {
      throw new Error('getaddrinfo ENOTFOUND');
    },
  });
  await assert.rejects(down.forecast(PARIS), { kind: 'unreachable' });
});

test('the usage of the day', async () => {
  const client = createSunsethueClient({ getKey: () => 'k', fetch: fakeFetch() });
  assert.deepEqual(await client.usage(), { used: 30, quota: 1000, plan: 'free' });
  assert.deepEqual(parseUsage({ daily_usage: 'x' }), { used: null, quota: null, plan: '' });
});
