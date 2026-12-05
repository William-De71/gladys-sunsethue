// A Sunsethue forecast for Paris behind one fake fetch. Tests never touch the
// network.
//
// test/fixtures/forecast-paris.json follows the answer documented by
// Sunsethue (documenter.getpostman.com/view/39964523/2sAYBUDY4W): same keys,
// "Poor" / "Fair" capitalized as in the documented examples, a last event
// without model data. The values are made up around the real times of the
// sun in Paris on 2026-12-05 (no real key was used to write it).

import { readFileSync } from 'node:fs';

export const NOW = Date.parse('2026-12-05T13:00:00Z'); // 14:00 in Paris
export const MINUTE = 60000;
export const HOUR = 3600000;
export const PARIS = { lat: 48.8566, lon: 2.3522 };
export const FORECAST = JSON.parse(
  readFileSync(new URL('../fixtures/forecast-paris.json', import.meta.url), 'utf8'),
);
export const USAGE = { daily_usage: 30, daily_quota: 1000, plan: 'free', time: FORECAST.time };

/**
 * @description A deep copy of the forecast, changed by a function.
 * @param {Function} [change] - `(body) => void`.
 * @returns {object} The body.
 */
export function forecastWith(change = () => {}) {
  const body = structuredClone(FORECAST);
  change(body);
  return body;
}

/**
 * @description A fake fetch answering like Sunsethue.
 * @param {object} [options] - Options.
 * @param {Function} [options.forecast] - `(url) => object`: the /forecast answer.
 * @param {Function} [options.status] - `(url) => number`: an HTTP status to force.
 * @param {Function} [options.error] - `(url) => object`: the body of a refused request.
 * @returns {Function & { calls: Array<{ url: string, headers: object }> }} The fake.
 */
export function fakeFetch({
  forecast = () => FORECAST,
  status = () => 200,
  error = () => ({ status: 400, code: 202, message: 'Invalid API key' }),
} = {}) {
  const calls = [];
  const fetch = async (url, options = {}) => {
    calls.push({ url, headers: options.headers ?? {} });
    const code = status(url);
    const answer = (body) => ({
      status: code,
      ok: code >= 200 && code < 300,
      text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
    });
    if (code >= 400) return answer(error(url));
    if (url.includes('/forecast?')) return answer(forecast(url));
    if (url.endsWith('/usage')) return answer(USAGE);
    throw new Error(`unexpected URL ${url}`);
  };
  fetch.calls = calls;
  return fetch;
}

export const silent = { info() {}, warn() {}, error() {}, debug() {} };
