// The integration end to end, against the fake Gladys of the SDK (it checks
// the devices and the states like the host API does) and a fake of Sunsethue
// serving the documented answer: places, devices and states, the reading
// rhythm, the scene triggers, the scene action, the widgets, the status.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createApp } from '../src/app.js';
import { TRIGGERS } from '../src/events.js';
import { WIDGETS } from '../src/widgets.js';
import { fakeFetch, forecastWith, silent, NOW, MINUTE, PARIS } from './helpers/fixtures.js';

const HOUSE = { selector: 'paris', name: 'Maison', latitude: PARIS.lat, longitude: PARIS.lon };
const DEVICE = 'ext:test-integration:place:house-paris';
const CONFIG = { api_key: 'k-123', house_1: 'paris', language: 'fr' };

/**
 * @description A started integration on a controllable clock.
 * @param {object} [options] - `{ config, houses, fetch }`.
 * @returns {Promise<object>} `{ gladys, app, fetch, clock }`.
 */
async function startApp({ config = CONFIG, houses = [HOUSE], fetch = fakeFetch() } = {}) {
  const clock = { now: NOW };
  const gladys = createFakeGladys({ config, houses });
  const app = createApp(gladys, {
    fetchImpl: fetch,
    now: () => clock.now,
    sleep: async (ms) => {
      clock.now += ms;
    },
    timezone: 'Europe/Paris',
    clock: false,
    logger: silent,
  });
  await gladys.connect();
  return { gladys, app, fetch, clock };
}

const created = async (gladys, externalId = DEVICE) => {
  const device = gladys.fake.discoveredDevices.find((d) => d.external_id === externalId);
  await gladys.fake.deviceCreated(device);
};
const eventsOf = (gladys, key) => gladys.fake.sceneEvents.filter((event) => event.key === key);
const content = async (gladys, key, options = {}) =>
  (await gladys.fake.widgetGet(key, options)).data.content;
const forecasts = (fetch) => fetch.calls.filter((call) => call.url.includes('/forecast?')).length;

/**
 * @description Move the clock minute by minute, like the integration's timer.
 * @param {object} app - The app.
 * @param {object} clock - The clock.
 * @param {string} iso - The instant to reach.
 */
async function runUntil(app, clock, iso) {
  const target = Date.parse(iso);
  while (clock.now < target) {
    clock.now = Math.min(target, clock.now + MINUTE);
    await app.tick();
  }
}

test('a house becomes a device with three read-only features', async (t) => {
  const { gladys } = await startApp();
  t.after(() => gladys.fake.shutdown());
  const [device] = gladys.fake.discoveredDevices;
  assert.deepEqual(
    [device.external_id, device.name, device.should_poll],
    [DEVICE, 'Sunsethue Maison', false],
  );
  assert.deepEqual(
    device.features.map((f) => [
      f.external_id.split(':').pop(),
      f.category,
      f.type,
      f.unit,
      f.min,
      f.max,
      f.read_only,
      f.has_feedback,
    ]),
    [
      ['sunset_quality', 'level-sensor', 'decimal', 'percent', 0, 100, true, false],
      ['sunrise_quality', 'level-sensor', 'decimal', 'percent', 0, 100, true, false],
      ['forecast', 'text', 'text', undefined, 0, 0, true, false],
    ],
  );
  assert.equal(gladys.fake.connectionStatus.connected, true);
  assert.equal(
    gladys.fake.connectionStatus.message.fr,
    'Sunsethue lu pour 1 lieu(x). 30 crédits utilisés sur 1000 aujourd’hui.',
  );
});

test('creating the device publishes its states', async (t) => {
  const { gladys } = await startApp();
  t.after(() => gladys.fake.shutdown());
  await created(gladys);
  assert.equal(gladys.fake.lastState(`${DEVICE}:sunset_quality`), 52);
  assert.equal(gladys.fake.lastState(`${DEVICE}:sunrise_quality`), 12);
  assert.equal(
    gladys.fake.lastState(`${DEVICE}:forecast`),
    'Ce soir, coucher de soleil à 16:53 : bon (52 %). Demain matin, lever de soleil à 08:34 : médiocre (12 %).',
  );
});

test('reading rhythm: one forecast at the start, the next after the next run, a widget costs nothing', async (t) => {
  const { gladys, app, fetch, clock } = await startApp();
  t.after(() => gladys.fake.shutdown());
  assert.equal(forecasts(fetch), 1);
  assert.ok(fetch.calls.some((call) => call.url.endsWith('/usage')));
  await content(gladys, WIDGETS.NEXT_EVENT);
  await content(gladys, WIDGETS.OUTLOOK);
  await runUntil(app, clock, '2026-12-05T17:14:00Z');
  assert.equal(forecasts(fetch), 1, 'nothing before 17:15 UTC (run of 17:00 + 15 min)');
  await runUntil(app, clock, '2026-12-05T17:16:00Z');
  assert.equal(forecasts(fetch), 2);
});

test('the sunset turns great: a forecast_changed event, the states follow', async (t) => {
  let body = forecastWith();
  const fetch = fakeFetch({ forecast: () => body });
  const { gladys } = await startApp({ fetch });
  t.after(() => gladys.fake.shutdown());
  await created(gladys);
  assert.equal(
    eventsOf(gladys, TRIGGERS.FORECAST_CHANGED).length,
    0,
    'the first reading is a baseline',
  );
  body = forecastWith((b) => {
    b.data[1].quality = 0.78;
    b.data[1].quality_text = 'Great';
    b.next_expected_update = '2026-12-05T23:00:00.000Z';
  });
  await gladys.fake.action('check_places');
  const [event] = eventsOf(gladys, TRIGGERS.FORECAST_CHANGED);
  assert.deepEqual(
    [
      event.data.device,
      event.data.event_type,
      event.data.change,
      event.data.quality_class,
      event.data.previous_class,
      event.data.quality,
      event.data.time,
      event.data.day,
    ],
    [DEVICE, 'sunset', 'up', 'great', 'good', 78, '16:53', 'today'],
  );
  assert.equal(
    event.data.summary,
    'Maison : Ce soir, le coucher de soleil s’annonce mieux : très bon (78 %), contre bon avant.',
  );
  assert.equal(gladys.fake.lastState(`${DEVICE}:sunset_quality`), 78);
});

test('golden hour, blue hour, then tomorrow evening takes the place of tonight', async (t) => {
  const { gladys, app, clock } = await startApp();
  t.after(() => gladys.fake.shutdown());
  await created(gladys);
  await app.tick();
  await runUntil(app, clock, '2026-12-05T16:40:00Z');
  const magic = eventsOf(gladys, TRIGGERS.MAGIC_HOUR_STARTED).map((e) => [
    e.data.kind,
    e.data.starts_at,
    e.data.ends_at,
    e.data.event_type,
    e.data.quality_class,
  ]);
  assert.deepEqual(magic, [
    ['golden_hour', '16:38', '17:07', 'sunset', 'good'],
    ['blue_hour', '17:13', '17:31', 'sunset', 'good'],
  ]);
  assert.equal(
    eventsOf(gladys, TRIGGERS.MAGIC_HOUR_STARTED)[0].data.summary,
    'Maison : début de l’heure dorée, jusqu’à 17:07 (coucher de soleil bon (52 %)).',
  );
  const [next] = eventsOf(gladys, TRIGGERS.FORECAST_CHANGED);
  assert.deepEqual(
    [next.data.change, next.data.day, next.data.quality_class, next.data.date],
    ['new', 'tomorrow', 'great', '2026-12-06'],
  );
  assert.equal(gladys.fake.lastState(`${DEVICE}:sunset_quality`), 74, 'the device follows');
});

test('widgets: valid contents in the four languages, Sunsethue named', async (t) => {
  const { gladys } = await startApp();
  t.after(() => gladys.fake.shutdown());
  for (const language of ['en', 'fr', 'de', 'es']) {
    for (const [key, settings] of [
      [WIDGETS.NEXT_EVENT, {}],
      [WIDGETS.NEXT_EVENT, { event: 'sunrise' }],
      [WIDGETS.NEXT_EVENT, { event: 'next' }],
      [WIDGETS.OUTLOOK, {}],
    ]) {
      const widget = await content(gladys, key, { language, settings });
      const { warnings } = validateWidgetContent(widget);
      assert.deepEqual(warnings ?? [], [], `${key} ${language}`);
      assert.ok(
        JSON.stringify(widget).includes('Sunsethue'),
        `${key} ${language} credits Sunsethue`,
      );
    }
  }
  const next = await content(gladys, WIDGETS.NEXT_EVENT, { language: 'fr' });
  assert.equal(next.components[0].text, 'Ce soir · Bon');
  assert.deepEqual(
    next.components.filter((c) => c.type !== 'text').map((c) => [c.type, c.value]),
    [
      ['gauge', 52],
      ['value', '16:53'],
      ['value', '16:38'],
      ['value', '17:13'],
      ['value', 35],
      ['value', 'SO'],
    ],
  );
  const outlook = await content(gladys, WIDGETS.OUTLOOK, { language: 'fr' });
  assert.equal(outlook.components[0].text, 'Le plus beau : lun. 7 déc. matin');
  assert.equal(outlook.components[2].items.length, 5, 'this morning is over');
  assert.deepEqual(outlook.components[2].items[4].value, 'pas de prévision');
});

test('the scene action reads from memory: no credit', async (t) => {
  const { gladys, fetch } = await startApp();
  t.after(() => gladys.fake.shutdown());
  const calls = fetch.calls.length;
  const { outputs } = (
    await gladys.fake.sceneAction('get_forecast', {
      device: DEVICE,
      event_type: 'sunrise',
      day: 'day_after',
    })
  ).data;
  assert.deepEqual(
    [
      outputs.available,
      outputs.date,
      outputs.time,
      outputs.quality,
      outputs.quality_class,
      outputs.golden_hour_start,
      outputs.blue_hour_end,
    ],
    [true, '2026-12-07', '08:35', 86, 'excellent', '08:22', '08:14'],
  );
  assert.equal(fetch.calls.length, calls);
  const noneOutputs = (
    await gladys.fake.sceneAction('get_forecast', {
      event_type: 'sunset',
      day: 'day_after',
    })
  ).data.outputs;
  assert.deepEqual(
    [noneOutputs.available, noneOutputs.quality, noneOutputs.time],
    [false, -1, '16:53'],
  );
});

test('no key: nothing is read, the status says what to do', async (t) => {
  const fetch = fakeFetch();
  const { gladys } = await startApp({ config: { house_1: 'paris' }, fetch });
  t.after(() => gladys.fake.shutdown());
  assert.equal(fetch.calls.length, 0);
  assert.equal(gladys.fake.connectionStatus.connected, false);
  assert.match(gladys.fake.connectionStatus.message.en, /Type your Sunsethue API key/);
  const widget = await content(gladys, WIDGETS.NEXT_EVENT, { language: 'en' });
  assert.match(widget.components[0].text, /API key/);
});

test('a refused key: told once, not asked again every minute', async (t) => {
  const fetch = fakeFetch({ status: () => 400 });
  const { gladys, app, clock } = await startApp({ fetch });
  t.after(() => gladys.fake.shutdown());
  assert.equal(gladys.fake.connectionStatus.connected, false);
  assert.match(gladys.fake.connectionStatus.message.fr, /refuse la clé/);
  const calls = fetch.calls.length;
  await runUntil(app, clock, '2026-12-05T15:00:00Z');
  assert.equal(fetch.calls.length, calls, 'the next try is in 6 hours');
});

test('the quota of the day used up: next reading after midnight UTC', async (t) => {
  const fetch = fakeFetch({
    status: () => 400,
    error: () => ({ status: 400, code: 204, message: 'Exceeded daily quota' }),
  });
  const { gladys, app } = await startApp({ fetch });
  t.after(() => gladys.fake.shutdown());
  assert.match(gladys.fake.connectionStatus.message.en, /credits of the day are used up/);
  assert.equal(app.watcher.errorOf(app.places()[0]).kind, 'quota');
});

test('a house without a position, coordinates typed by hand', async (t) => {
  const { gladys } = await startApp({
    config: { api_key: 'k', house_1: 'nowhere', coords_2: '43.2965, 5.3698' },
    houses: [{ selector: 'nowhere', name: 'Chalet' }],
  });
  t.after(() => gladys.fake.shutdown());
  assert.deepEqual(
    gladys.fake.discoveredDevices.map((d) => d.external_id),
    ['ext:test-integration:place:point-n43297-e5370'],
  );
  assert.match(gladys.fake.connectionStatus.message.en, /Chalet has no position/);
});

test('the check action: each forecast and the credits, in four languages', async (t) => {
  const { gladys } = await startApp();
  t.after(() => gladys.fake.shutdown());
  const { message } = (await gladys.fake.action('check_places')).data;
  assert.match(message.fr, /^Maison \(48\.8566, 2\.3522\) : Ce soir, coucher de soleil à 16:53/);
  assert.match(message.en, /30 of 1000 credits used today\.$/);
  for (const language of ['de', 'es']) assert.ok(message[language]);
});
