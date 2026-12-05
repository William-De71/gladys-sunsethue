// The widgets and the scene payloads against the limits of Gladys: the
// content budget, the flat event data, the declared outputs only.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { parseForecast } from '../src/sunsethue-api.js';
import { buildNextEventWidget, buildOutlookWidget, ttlFor } from '../src/widgets.js';
import { forecastEvent, magicEvent, forecastOutputs } from '../src/events.js';
import { LANGUAGES } from '../src/i18n.js';
import { FORECAST, NOW, forecastWith } from './helpers/fixtures.js';

const manifest = JSON.parse(
  readFileSync(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const TZ = 'Europe/Paris';
const place = { id: 'house-paris', label: 'Maison', lat: 48.8566, lon: 2.3522, house: 'paris' };
const snapshot = { place, events: parseForecast(FORECAST).events };
const gladys = {
  externalIds: (type, id) => ({
    device: `ext:x:${type}:${id}`,
    feature: (key) => `ext:x:${type}:${id}:${key}`,
  }),
};
const counts = (content) =>
  content.components.reduce((all, c) => ({ ...all, [c.type]: (all[c.type] ?? 0) + 1 }), {});

test('next_event: within the budget of a card, in every language and for every event', () => {
  for (const language of LANGUAGES) {
    for (const event of ['sunset', 'sunrise', 'next']) {
      const content = buildNextEventWidget({
        snapshot,
        now: NOW,
        timezone: TZ,
        language,
        settings: { event },
      });
      assert.deepEqual(validateWidgetContent(content).warnings ?? [], [], `${language} ${event}`);
      const c = counts(content);
      assert.ok(content.components.length <= 8);
      assert.ok((c.gauge ?? 0) + (c.value ?? 0) <= 6);
      assert.ok(c.text <= 2);
    }
  }
});

test('next_event without a forecast: no gauge, the times still shown', () => {
  const content = buildNextEventWidget({
    snapshot,
    now: Date.parse('2026-12-06T17:00:00Z'),
    timezone: TZ,
    language: 'en',
  });
  assert.equal(content.components[0].text, 'Tomorrow evening · no forecast');
  assert.ok(!content.components.some((c) => c.type === 'gauge'));
  assert.equal(content.components.find((c) => c.type === 'value').value, '16:53');
});

test('outlook: one status row a coming event, colored by quality', () => {
  const content = buildOutlookWidget({ snapshot, now: NOW, timezone: TZ, language: 'en' });
  assert.deepEqual(validateWidgetContent(content).warnings ?? [], []);
  assert.deepEqual(
    content.components[2].items.map((item) => [item.label, item.value, item.color]),
    [
      ['Tonight · 16:53', 'Good · 52 %', 'primary'],
      ['Tomorrow morning · 08:34', 'Poor · 12 %', 'neutral'],
      ['Tomorrow evening · 16:53', 'Great · 74 %', 'success'],
      ['Mon, Dec 7, morning · 08:35', 'Excellent · 86 %', 'success'],
      ['Mon, Dec 7, evening · 16:53', 'no forecast', 'neutral'],
    ],
  );
});

test('a widget lives until the next moment that changes it', () => {
  const events = parseForecast(FORECAST).events;
  // At 15:30 UTC, the golden hour starts at 15:38.
  assert.equal(ttlFor(events, Date.parse('2026-12-05T15:30:00Z')), 8 * 60 + 5);
  assert.equal(ttlFor(events, NOW), 600, '10 minutes at most');
  assert.equal(ttlFor([], NOW), 600);
});

test('scene payloads: flat, bounded, the declared variables and outputs only', () => {
  const context = { now: NOW, timezone: TZ, language: 'de' };
  const events = parseForecast(forecastWith()).events;
  const declared = (key) =>
    new Set([
      'device',
      ...manifest.scene_triggers.find((trigger) => trigger.key === key).variables.map((v) => v.key),
      ...manifest.scene_triggers.find((trigger) => trigger.key === key).fields.map((f) => f.key),
    ]);
  const payloads = [
    forecastEvent(gladys, place, { event: events[1], change: 'up', previous: 'fair' }, context),
    forecastEvent(gladys, place, { event: events[3], change: 'new', previous: null }, context),
    magicEvent(
      gladys,
      place,
      { kind: 'blue_hour', event: events[1], start: events[1].blue.start, end: events[1].blue.end },
      context,
    ),
  ];
  for (const { key, data } of payloads) {
    const allowed = declared(key);
    assert.ok(Object.keys(data).length <= 30, key);
    for (const [name, value] of Object.entries(data)) {
      assert.ok(allowed.has(name), `${key}: ${name} is not declared`);
      assert.ok(
        value === null ||
          typeof value === 'boolean' ||
          (typeof value === 'number' && Number.isFinite(value)) ||
          (typeof value === 'string' && value.length <= 1000),
        `${key}.${name}`,
      );
    }
  }
  assert.equal(
    payloads[1].data.summary,
    'Maison: Morgen Abend, Sonnenuntergang um 16:53, Vorhersage sehr gut (74 %).',
  );
  const outputs = forecastOutputs(
    gladys,
    snapshot,
    { event_type: 'sunset', day: 'today' },
    context,
  );
  const action = manifest.scene_actions[0];
  assert.deepEqual(Object.keys(outputs).sort(), action.outputs.map((o) => o.key).sort());
  for (const output of action.outputs) {
    assert.equal(typeof outputs[output.key], output.type, output.key);
  }
});
