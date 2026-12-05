// -----------------------------------------------------------------------------
// What changed, per place (pure logic, memory only):
//
//   - `forecast_changed`    the current sunrise (or sunset) changed class
//                           (`up` / `down`, a new run of the model), or the
//                           next one took its place once it was over (`new`,
//                           with its first forecast);
//   - `magic_hour_started`  a golden hour or a blue hour starts.
//
// The first look at a place is a baseline: no event replays a forecast
// already there when the integration starts or a place is added, and no magic
// hour that started before is announced. The rootfs is read-only and nothing
// is stored: a restart is a new baseline.
// -----------------------------------------------------------------------------

import { TYPES, currentEvent, magicHoursStarting } from './forecast.js';
import { qualityClass, qualityRank } from './quality.js';

// A magic hour noticed later than this (the host slept, the integration was
// stopped) is not announced: the moment is gone.
const LATE_MS = 15 * 60 * 1000;

/**
 * @description Create the tracker.
 * @returns {object} The tracker.
 */
function createTracker() {
  // place id -> { sunrise: { time, quality }, sunset: { time, quality } }
  const known = new Map();
  // place id -> the instant magic hours were last looked for
  const lookedAt = new Map();

  return {
    /**
     * @param {string} placeId - The place.
     * @param {Array<object>} events - The events of its forecast.
     * @param {number} now - Now, in ms.
     * @returns {Array<{ type: string, event: object, change: string, previous: string|null }>}
     * The changes (change: new, up or down).
     */
    forecast(placeId, events, now) {
      const before = known.get(placeId);
      const after = { ...before };
      const changes = [];
      for (const type of TYPES) {
        const event = currentEvent(events, type, now);
        const quality = event?.modelData ? qualityClass(event.qualityText, event.quality) : null;
        // No forecast for the current event (beyond 70° N, a model hiccup):
        // keep what is known, nothing to tell.
        if (!event || !quality) continue;
        const last = before?.[type];
        after[type] = { time: event.time, quality };
        if (!before || !last) continue;
        if (last.time !== event.time) {
          changes.push({ type, event, change: 'new', previous: null });
        } else if (last.quality !== quality) {
          changes.push({
            type,
            event,
            change: qualityRank(quality) > qualityRank(last.quality) ? 'up' : 'down',
            previous: last.quality,
          });
        }
      }
      known.set(placeId, after);
      return changes;
    },

    /**
     * @param {string} placeId - The place.
     * @param {Array<object>} events - The events of its forecast.
     * @param {number} now - Now, in ms.
     * @returns {Array<object>} The magic hours that started since the last look.
     */
    magicHours(placeId, events, now) {
      const from = lookedAt.get(placeId);
      lookedAt.set(placeId, now);
      if (from === undefined || now <= from) return [];
      return magicHoursStarting(events, from, now).filter(
        (window) => now - window.start <= LATE_MS,
      );
    },

    /** @param {string} placeId - A place removed or moved: a new baseline. */
    forget(placeId) {
      known.delete(placeId);
      lookedAt.delete(placeId);
    },
  };
}

export { LATE_MS, createTracker };
