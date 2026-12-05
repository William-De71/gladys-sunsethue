// -----------------------------------------------------------------------------
// The readings of Sunsethue, on the integration's own clock (one look a
// minute, a request only when due):
//
//   - a forecast per place: at the start, then once the next run of the model
//     is out (`next_expected_update` of the last answer, plus 15 minutes for
//     the margin), never sooner than 1 hour after the last reading nor later
//     than 12 hours. About 4 readings a day: 4 × 30 = 120 credits a place,
//     360 for three places, inside the 1,000 of the free plan;
//   - the credits of the day (/usage, free) after each round that read a
//     forecast.
//
// After a failure: the refused key waits for a new configuration (or 6
// hours), the daily quota waits for the next day in UTC (00:10), anything
// else is tried again in 30 minutes. A failed reading keeps the last
// forecast. Never two requests at once, 1 second apart. A widget never costs
// a request.
// -----------------------------------------------------------------------------

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const MIN_EVERY_MS = HOUR;
const MAX_EVERY_MS = 12 * HOUR;
const DEFAULT_EVERY_MS = 6 * HOUR;
const AFTER_RUN_MS = 15 * MINUTE;
const RETRY_MS = 30 * MINUTE;
const KEY_RETRY_MS = 6 * HOUR;
const SPACING_MS = 1000;
const TICK_MS = MINUTE;

/**
 * @description When to read a forecast again after a success.
 * @param {number} fetchedAt - The reading (ms).
 * @param {number|null} nextUpdate - `next_expected_update` (ms), null when none is expected.
 * @returns {number} The instant (ms).
 */
function nextReadAfter(fetchedAt, nextUpdate) {
  const wanted = nextUpdate === null ? fetchedAt + DEFAULT_EVERY_MS : nextUpdate + AFTER_RUN_MS;
  return Math.min(fetchedAt + MAX_EVERY_MS, Math.max(fetchedAt + MIN_EVERY_MS, wanted));
}

/**
 * @description When to try again after a failure.
 * @param {Error} err - The error (its `kind`).
 * @param {number} now - Now (ms).
 * @returns {number} The instant (ms).
 */
function retryAfter(err, now) {
  if (err?.kind === 'key') return now + KEY_RETRY_MS;
  if (err?.kind === 'quota') {
    const day = new Date(now);
    return Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + 1, 0, 10);
  }
  return now + RETRY_MS;
}

/**
 * @description Create the watcher.
 * @param {object} options - Options.
 * @param {object} options.client - The Sunsethue client.
 * @param {Function} options.getPlaces - `() => Array<place>`.
 * @param {Function} options.onRound - `(readIds) => Promise` after each round that read a forecast.
 * @param {Function} [options.onTick] - `() => Promise` every minute, after the round.
 * @param {Function} [options.now] - `() => number` (ms).
 * @param {Function} [options.sleep] - `(ms) => Promise`.
 * @param {object} [options.logger] - Logger.
 * @returns {object} The watcher.
 */
function createWatcher({
  client,
  getPlaces,
  onRound,
  onTick = async () => {},
  now = () => Date.now(),
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms).unref?.()),
  logger = null,
}) {
  // place id -> { forecast, fetchedAt, nextReadAt, error }
  const data = new Map();
  let usage = null;
  let lastRequest = 0;
  let timer = null;
  let running = Promise.resolve();

  const entry = (id) => {
    if (!data.has(id))
      data.set(id, { forecast: null, fetchedAt: null, nextReadAt: 0, error: null });
    return data.get(id);
  };

  const spaced = async (call) => {
    const wait = lastRequest + SPACING_MS - now();
    if (wait > 0) await sleep(wait);
    lastRequest = now();
    return call();
  };

  /**
   * @description Read the forecast of a place.
   * @param {object} place - The place.
   * @returns {Promise<boolean>} True when read.
   */
  async function readForecast(place) {
    const state = entry(place.id);
    try {
      const forecast = await spaced(() => client.forecast(place));
      state.forecast = forecast;
      state.fetchedAt = now();
      state.nextReadAt = nextReadAfter(state.fetchedAt, forecast.nextUpdate);
      state.error = null;
      return true;
    } catch (err) {
      state.error = err;
      state.nextReadAt = retryAfter(err, now());
      logger?.warn(`Sunsethue forecast, ${place.label}: ${err.kind ?? ''} ${err.message}`);
      return false;
    }
  }

  /** @description Read the credits of the day (free); a failure only keeps the last. */
  async function readUsage() {
    try {
      usage = { ...(await spaced(() => client.usage())), at: now() };
    } catch (err) {
      logger?.debug?.(`Sunsethue usage: ${err.kind ?? ''} ${err.message}`);
    }
  }

  /**
   * @description Read what is due, then call onRound with what was read.
   * @param {object} [options] - `{ force }`: read every place now.
   * @returns {Promise<void>}
   */
  async function roundNow({ force = false } = {}) {
    const places = getPlaces();
    const ids = new Set(places.map((place) => place.id));
    for (const id of [...data.keys()]) if (!ids.has(id)) data.delete(id);
    const read = [];
    let tried = false;
    for (const place of places) {
      const state = entry(place.id);
      if (force || now() >= state.nextReadAt) {
        tried = true;
        if (await readForecast(place)) read.push(place.id);
        else if (state.error?.kind === 'key' || state.error?.kind === 'quota') {
          for (const other of places) {
            if (other.id === place.id) continue;
            const otherState = entry(other.id);
            otherState.error = state.error;
            otherState.nextReadAt = Math.max(otherState.nextReadAt, state.nextReadAt);
          }
          break;
        }
      }
    }
    if (read.length > 0) await readUsage();
    if (tried) await onRound(read);
  }

  /**
   * @description One round at a time.
   * @param {object} [options] - `{ force }`.
   * @returns {Promise<void>}
   */
  function round(options) {
    running = running
      .then(() => roundNow(options))
      .catch((err) => logger?.error('Sunsethue round failed', err));
    return running;
  }

  /** @returns {Promise<void>} A round, then the minute look of the app. */
  function tick() {
    running = running
      .then(() => roundNow())
      .then(() => onTick())
      .catch((err) => logger?.error('Sunsethue tick failed', err));
    return running;
  }

  return {
    round,
    tick,
    /**
     * @param {object} place - The place.
     * @returns {object|null} `{ place, events, run, grid, fetchedAt, nextReadAt, error }`,
     * null before any successful reading.
     */
    snapshot(place) {
      const state = data.get(place.id);
      if (!state?.forecast) return null;
      return {
        place,
        events: state.forecast.events,
        run: state.forecast.run,
        grid: state.forecast.grid,
        fetchedAt: state.fetchedAt,
        nextReadAt: state.nextReadAt,
        error: state.error,
      };
    },
    /**
     * @param {object} place - The place.
     * @returns {Error|null} The error of its last reading.
     */
    errorOf: (place) => data.get(place.id)?.error ?? null,
    /** @returns {object|null} `{ used, quota, plan, at }`. */
    usage: () => usage,
    /** @description Forget the errors and read every place at the next round (new key). */
    reset() {
      for (const state of data.values()) {
        state.error = null;
        state.nextReadAt = 0;
      }
      usage = null;
    },
    start() {
      if (timer === null) {
        timer = setInterval(() => tick(), TICK_MS);
        timer.unref?.();
      }
    },
    stop() {
      if (timer !== null) clearInterval(timer);
      timer = null;
    },
  };
}

export {
  MIN_EVERY_MS,
  MAX_EVERY_MS,
  DEFAULT_EVERY_MS,
  AFTER_RUN_MS,
  RETRY_MS,
  KEY_RETRY_MS,
  SPACING_MS,
  nextReadAfter,
  retryAfter,
  createWatcher,
};
