// Reading a forecast at an instant, the quality classes, the compass, and
// what the tracker tells the scenes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseForecast } from '../src/sunsethue-api.js';
import { currentEvent, dayOf, eventOn, magicHoursStarting, magicHourAt } from '../src/forecast.js';
import { qualityClass, percent, QUALITIES } from '../src/quality.js';
import { compassPoint, parseCoordinates, placeId } from '../src/geo.js';
import { createTracker, LATE_MS } from '../src/tracker.js';
import { FORECAST, forecastWith, MINUTE } from './helpers/fixtures.js';

const TZ = 'Europe/Paris';
const events = parseForecast(FORECAST).events;
const at = (iso) => Date.parse(iso);

test('quality classes: the text of the API first, else the bounds of the documentation', () => {
  assert.equal(qualityClass('Great', 0.1), 'great');
  assert.equal(qualityClass('excellent', null), 'excellent');
  assert.deepEqual(
    [0, 0.2, 0.21, 0.4, 0.41, 0.6, 0.61, 0.8, 0.81, 1].map((q) => qualityClass(null, q)),
    ['poor', 'poor', 'fair', 'fair', 'good', 'good', 'great', 'great', 'excellent', 'excellent'],
  );
  assert.equal(qualityClass(undefined, undefined), null);
  assert.deepEqual(QUALITIES, ['poor', 'fair', 'good', 'great', 'excellent']);
  assert.equal(percent(0.524), 52);
  assert.equal(percent(null), null);
});

test('the current event stays until its blue hour is over', () => {
  const sunset = (iso) => currentEvent(events, 'sunset', at(iso));
  assert.equal(sunset('2026-12-05T13:00:00Z').time, at('2026-12-05T15:53:00Z'));
  assert.equal(sunset('2026-12-05T16:20:00Z').time, at('2026-12-05T15:53:00Z'), 'blue hour');
  assert.equal(sunset('2026-12-05T16:31:00Z').time, at('2026-12-06T15:53:00Z'), 'dark');
  assert.equal(
    currentEvent(events, 'sunrise', at('2026-12-05T13:00:00Z')).time,
    at('2026-12-06T07:34:00Z'),
  );
  assert.equal(currentEvent(events, 'next', at('2026-12-05T13:00:00Z')).type, 'sunset');
  assert.equal(currentEvent(events, 'sunset', at('2026-12-09T00:00:00Z')), null);
});

test('days from the house, in its timezone', () => {
  const now = at('2026-12-05T13:00:00Z');
  assert.deepEqual(
    events.map((event) => dayOf(event, now, TZ)),
    ['today', 'today', 'tomorrow', 'tomorrow', 'day_after', 'day_after'],
  );
  assert.equal(eventOn(events, 'sunrise', 'day_after', now, TZ).quality, 0.86);
  // Just before midnight in Paris (23:30 UTC = 00:30): already the next day.
  assert.equal(dayOf(events[2], at('2026-12-05T23:30:00Z'), TZ), 'today');
});

test('magic hours: those that start in a span, the one going on', () => {
  const windows = magicHoursStarting(
    events,
    at('2026-12-05T13:00:00Z'),
    at('2026-12-05T16:15:00Z'),
  );
  assert.deepEqual(
    windows.map((w) => [w.kind, w.event.type]),
    [
      ['golden_hour', 'sunset'],
      ['blue_hour', 'sunset'],
    ],
  );
  assert.equal(magicHourAt(events, at('2026-12-05T15:40:00Z')).kind, 'golden_hour');
  assert.equal(magicHourAt(events, at('2026-12-05T14:00:00Z')), null);
});

test('places and compass', () => {
  assert.deepEqual(parseCoordinates('48,8566; 2,3522'), { lat: 48.8566, lon: 2.3522 });
  assert.equal(parseCoordinates('north pole'), null);
  assert.equal(placeId({ house: 'Main House', lat: 1, lon: 2 }), 'house-main-house');
  assert.equal(placeId({ lat: 48.8566, lon: -2.3522 }), 'point-n48857-w2352');
  assert.deepEqual([235.8, 124.2, 0, 359, 180].map(compassPoint), ['sw', 'se', 'n', 'n', 's']);
  assert.equal(compassPoint(null), null);
});

test('tracker: a baseline first, then up, down and new', () => {
  const tracker = createTracker();
  const now = at('2026-12-05T13:00:00Z');
  assert.deepEqual(tracker.forecast('p', events, now), [], 'baseline');
  assert.deepEqual(tracker.forecast('p', events, now + MINUTE), [], 'nothing changed');
  const better = parseForecast(
    forecastWith((body) => {
      body.data[1].quality = 0.7;
      body.data[1].quality_text = 'Great';
    }),
  ).events;
  const [up] = tracker.forecast('p', better, now + 2 * MINUTE);
  assert.deepEqual([up.type, up.change, up.previous], ['sunset', 'up', 'good']);
  const [down] = tracker.forecast('p', events, now + 3 * MINUTE);
  assert.deepEqual([down.change, down.previous], ['down', 'great']);
  // Tonight's blue hour is over: tomorrow's sunset takes its place.
  const changes = tracker.forecast('p', events, at('2026-12-05T16:31:00Z'));
  assert.deepEqual(
    changes.map((c) => [c.type, c.change, c.event.time]),
    [['sunset', 'new', at('2026-12-06T15:53:00Z')]],
  );
  tracker.forget('p');
  assert.deepEqual(tracker.forecast('p', better, now), [], 'a new baseline');
});

test('tracker: an event without model data is never "new"', () => {
  const tracker = createTracker();
  tracker.forecast('p', events, at('2026-12-06T12:00:00Z'));
  // The sunset of the 7th has no model data: the last one known stays.
  assert.deepEqual(tracker.forecast('p', events, at('2026-12-06T16:40:00Z')), []);
});

test('tracker: magic hours since the last look, not the missed ones', () => {
  const tracker = createTracker();
  assert.deepEqual(tracker.magicHours('p', events, at('2026-12-05T15:30:00Z')), [], 'baseline');
  assert.deepEqual(tracker.magicHours('p', events, at('2026-12-05T15:37:00Z')), []);
  const [golden] = tracker.magicHours('p', events, at('2026-12-05T15:38:00Z'));
  assert.equal(golden.kind, 'golden_hour');
  assert.deepEqual(tracker.magicHours('p', events, at('2026-12-05T15:39:00Z')), [], 'once');
  // The host slept from 16:00 to 16:40: the blue hour of 16:13 is gone.
  tracker.magicHours('p', events, at('2026-12-05T16:00:00Z'));
  assert.ok(at('2026-12-05T16:40:00Z') - at('2026-12-05T16:13:00Z') > LATE_MS);
  assert.deepEqual(tracker.magicHours('p', events, at('2026-12-05T16:40:00Z')), []);
});
