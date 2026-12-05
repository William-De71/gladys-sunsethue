// -----------------------------------------------------------------------------
// The Sunsethue API (https://sunsethue.com/dev-api, documented on
// documenter.getpostman.com/view/39964523/2sAYBUDY4W), by Tropoflow.
//
// Every request carries the personal key in the `x-api-key` header.
//   - GET /forecast?latitude=…&longitude=…  the sunrises and sunsets of the
//     next 3 days (6 events) of a place: `{ time, run, next_expected_update,
//     location, grid_location, data: [event, …] }`, an event being `{ type:
//     "sunrise"|"sunset", model_data, quality (0–1), quality_text,
//     cloud_cover (0–1), time (UTC), direction (degrees), magics: {
//     golden_hour: [start, end], blue_hour: [start, end] } }`; quality,
//     quality_text and cloud_cover only when `model_data` is true. Credits:
//     5 an event with model data, 1 without (30 for a full forecast);
//   - GET /usage  `{ daily_usage, daily_quota, plan, time }`, free.
//
// The ICON model of the DWD runs 4 times a day (results at about 05, 11, 17
// and 23 UTC), 0.25° grid, 72 h ahead, between 55° S and 70° N; Sunsethue
// asks to keep a forecast until `next_expected_update`.
//
// Errors come as HTTP 400 `{ status, code, message }`: code 201 "No API key",
// 202 "Invalid API key" (both seen live), 204 "Exceeded daily quota"
// (documented). Error kinds: `key` (missing or refused key), `quota`,
// `rejected` (another 400), `unavailable` (5xx, 429), `unreachable` (network,
// timeout), `unexpected` (an answer the integration does not understand).
//
// Coordinates are sent with 2 decimals (about 1 km): the forecast grid is
// 0.25° wide, and the exact address of the house never leaves Gladys.
// -----------------------------------------------------------------------------

const API_URL = 'https://api.sunsethue.com';
const TIMEOUT_MS = 20000;
const CODES = { NO_KEY: 201, INVALID_KEY: 202, QUOTA: 204 };

class SunsethueError extends Error {
  /**
   * @param {string} kind - key, quota, rejected, unavailable, unreachable or unexpected.
   * @param {string} message - The details, for the logs (never the key).
   * @param {number|null} [code] - The `code` of the API error.
   */
  constructor(kind, message, code = null) {
    super(message);
    this.name = 'SunsethueError';
    this.kind = kind;
    this.code = code;
  }
}

const numberOrNull = (value) =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

const instant = (value) => {
  const ms = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(ms) ? ms : null;
};

/**
 * @description A [start, end] window of the magics object.
 * @param {unknown} raw - The array.
 * @returns {{ start: number, end: number }|null} The window.
 */
function windowOf(raw) {
  if (!Array.isArray(raw) || raw.length !== 2) return null;
  const start = instant(raw[0]);
  const end = instant(raw[1]);
  return start !== null && end !== null && end >= start ? { start, end } : null;
}

/**
 * @description Read one event.
 * @param {unknown} raw - The event of the answer.
 * @returns {object|null} `{ type, time, modelData, quality, qualityText, cloudCover,
 * direction, golden, blue }`; null when it has no type or time.
 */
function parseEvent(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = raw.type === 'sunrise' || raw.type === 'sunset' ? raw.type : null;
  const time = instant(raw.time);
  if (!type || time === null) return null;
  const modelData = raw.model_data === true;
  const quality = modelData ? numberOrNull(raw.quality) : null;
  const cloudCover = modelData ? numberOrNull(raw.cloud_cover) : null;
  return {
    type,
    time,
    modelData: modelData && quality !== null,
    quality: quality === null ? null : Math.max(0, Math.min(1, quality)),
    qualityText: modelData && typeof raw.quality_text === 'string' ? raw.quality_text : null,
    cloudCover: cloudCover === null ? null : Math.max(0, Math.min(1, cloudCover)),
    direction: numberOrNull(raw.direction),
    golden: windowOf(raw.magics?.golden_hour),
    blue: windowOf(raw.magics?.blue_hour),
  };
}

/**
 * @description Read the /forecast answer.
 * @param {unknown} body - The parsed JSON.
 * @returns {object} `{ run, nextUpdate, grid, events }`, the events sorted by time.
 */
function parseForecast(body) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.data)) {
    throw new SunsethueError('unexpected', 'forecast: no data array');
  }
  const events = body.data
    .map(parseEvent)
    .filter(Boolean)
    .sort((a, b) => a.time - b.time);
  const grid = body.grid_location;
  return {
    run: instant(body.run),
    nextUpdate: instant(body.next_expected_update),
    grid:
      grid && numberOrNull(grid.latitude) !== null && numberOrNull(grid.longitude) !== null
        ? { lat: grid.latitude, lon: grid.longitude }
        : null,
    events,
  };
}

/**
 * @description Read the /usage answer.
 * @param {unknown} body - The parsed JSON.
 * @returns {{ used: number|null, quota: number|null, plan: string }} The usage.
 */
function parseUsage(body) {
  if (!body || typeof body !== 'object') throw new SunsethueError('unexpected', 'usage: not JSON');
  return {
    used: numberOrNull(body.daily_usage),
    quota: numberOrNull(body.daily_quota),
    plan: typeof body.plan === 'string' ? body.plan.slice(0, 20) : '',
  };
}

/**
 * @description The error of a refused request.
 * @param {number} status - The HTTP status.
 * @param {string} text - The body.
 * @returns {SunsethueError} The error.
 */
function errorOf(status, text) {
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    // Not JSON: the HTTP status alone tells.
  }
  const code = typeof body?.code === 'number' ? body.code : null;
  const message = typeof body?.message === 'string' ? body.message.slice(0, 200) : '';
  const details = `HTTP ${status}${code !== null ? `, code ${code}` : ''}${message ? `: ${message}` : ''}`;
  if (code === CODES.NO_KEY || code === CODES.INVALID_KEY || status === 401 || status === 403) {
    return new SunsethueError('key', details, code);
  }
  if (code === CODES.QUOTA || /quota/i.test(message)) {
    return new SunsethueError('quota', details, code);
  }
  if (status === 429 || status >= 500) return new SunsethueError('unavailable', details, code);
  return new SunsethueError('rejected', details, code);
}

/**
 * @description Create the Sunsethue client.
 * @param {object} options - Options.
 * @param {Function} options.getKey - `() => string`: the API key.
 * @param {Function} [options.fetch] - fetch implementation (tests).
 * @param {string} [options.userAgent] - User-Agent of the requests.
 * @returns {{ forecast: Function, usage: Function }} The client.
 */
function createSunsethueClient({
  getKey,
  fetch = globalThis.fetch,
  userAgent = 'gladys-sunsethue',
}) {
  /**
   * @description One GET, with the error kinds.
   * @param {string} path - The path and query.
   * @returns {Promise<unknown>} The parsed body.
   */
  async function get(path) {
    const key = getKey();
    if (!key) throw new SunsethueError('key', 'no API key configured', CODES.NO_KEY);
    let response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        headers: { 'x-api-key': key, 'User-Agent': userAgent, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new SunsethueError('unreachable', err.message);
    }
    const text = await response.text();
    if (!response.ok) throw errorOf(response.status, text);
    try {
      return JSON.parse(text);
    } catch {
      throw new SunsethueError('unexpected', 'not JSON');
    }
  }

  return {
    /**
     * @param {{ lat: number, lon: number }} point - The place.
     * @returns {Promise<object>} The forecast of the next 3 days.
     */
    async forecast({ lat, lon }) {
      return parseForecast(
        await get(`/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}`),
      );
    },
    /** @returns {Promise<object>} The credits of the day (free). */
    async usage() {
      return parseUsage(await get('/usage'));
    },
  };
}

export {
  API_URL,
  CODES,
  SunsethueError,
  parseEvent,
  parseForecast,
  parseUsage,
  errorOf,
  createSunsethueClient,
};
