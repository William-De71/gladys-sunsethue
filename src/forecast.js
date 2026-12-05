// -----------------------------------------------------------------------------
// Reading a forecast at a given instant (pure functions, no clock).
//
// An event (a sunrise or a sunset) stays "current" until the last of its
// moments is over: the event itself, its golden hour and its blue hour. So in
// the blue hour after a sunset, the sunset of tonight is still the one shown,
// and tomorrow's takes its place once the sky is dark.
// -----------------------------------------------------------------------------

import { addDays } from './dates.js';
import { localDay } from './time.js';

const TYPES = ['sunrise', 'sunset'];
const KINDS = ['golden_hour', 'blue_hour'];
const DAYS = ['today', 'tomorrow', 'day_after'];

/**
 * @description The instant an event is over (its last magic hour ended).
 * @param {object} event - An event of the forecast.
 * @returns {number} The instant in ms.
 */
const endOf = (event) => Math.max(event.time, event.golden?.end ?? 0, event.blue?.end ?? 0);

/**
 * @description The current event of a type: the first one not over yet.
 * @param {Array<object>} events - The events, sorted by time.
 * @param {'sunrise'|'sunset'|'next'} type - The type, `next` for either.
 * @param {number} now - Now, in ms.
 * @returns {object|null} The event.
 */
function currentEvent(events, type, now) {
  return (
    (events ?? []).find(
      (event) => (type === 'next' || event.type === type) && endOf(event) > now,
    ) ?? null
  );
}

/**
 * @description The day of an event, from the house: today, tomorrow, the day after.
 * @param {object} event - The event.
 * @param {number} now - Now, in ms.
 * @param {string} timezone - IANA timezone.
 * @returns {string|null} today, tomorrow or day_after; null otherwise.
 */
function dayOf(event, now, timezone) {
  const today = localDay(new Date(now), timezone);
  const day = localDay(new Date(event.time), timezone);
  const index = [0, 1, 2].findIndex((offset) => addDays(today, offset) === day);
  return index === -1 ? null : DAYS[index];
}

/**
 * @description The event of a type on a day.
 * @param {Array<object>} events - The events.
 * @param {'sunrise'|'sunset'} type - The type.
 * @param {string} day - today, tomorrow or day_after.
 * @param {number} now - Now, in ms.
 * @param {string} timezone - IANA timezone.
 * @returns {object|null} The event.
 */
function eventOn(events, type, day, now, timezone) {
  return (
    (events ?? []).find((event) => event.type === type && dayOf(event, now, timezone) === day) ??
    null
  );
}

/**
 * @description The magic hours (golden and blue) that start in a span of time.
 * @param {Array<object>} events - The events.
 * @param {number} from - Start of the span, excluded (ms).
 * @param {number} to - End of the span, included (ms).
 * @returns {Array<{ kind: string, event: object, start: number, end: number }>} The windows, in order.
 */
function magicHoursStarting(events, from, to) {
  const windows = [];
  for (const event of events ?? []) {
    for (const kind of KINDS) {
      const window = kind === 'golden_hour' ? event.golden : event.blue;
      if (window && window.start > from && window.start <= to) {
        windows.push({ kind, event, start: window.start, end: window.end });
      }
    }
  }
  return windows.sort((a, b) => a.start - b.start);
}

/**
 * @description The magic hour going on at an instant, if any.
 * @param {Array<object>} events - The events.
 * @param {number} now - Now, in ms.
 * @returns {{ kind: string, event: object, start: number, end: number }|null} The window.
 */
function magicHourAt(events, now) {
  for (const event of events ?? []) {
    for (const kind of KINDS) {
      const window = kind === 'golden_hour' ? event.golden : event.blue;
      if (window && window.start <= now && now < window.end) {
        return { kind, event, start: window.start, end: window.end };
      }
    }
  }
  return null;
}

export { TYPES, KINDS, DAYS, endOf, currentEvent, dayOf, eventOn, magicHoursStarting, magicHourAt };
