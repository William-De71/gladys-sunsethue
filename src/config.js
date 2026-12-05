// -----------------------------------------------------------------------------
// Configuration of the Sunsethue integration.
//
// Fields of the config_schema:
//   - `api_key`     the personal key of the Sunsethue API (secret), made in
//                   the API portal of sunsethue.com (free plan: 1,000 credits
//                   a day, personal use);
//   per place (`<n>` from 1 to 3):
//   - `house_<n>`   a house of Gladys (`source: "houses"`), located in
//                   Settings > Houses;
//   - `coords_<n>`  or coordinates typed by hand ("43.2965, 5.3698"): they
//                   win over the house (a viewpoint, a holiday home);
//   and:
//   - `language`    language of the texts Gladys does not ask for in a
//                   language (feature names, scene texts): `auto` follows
//                   the language of the last widget request.
//
// Internal key, outside the config_schema (never shown in the UI):
//   - `last_language` language of the last widget request.
// -----------------------------------------------------------------------------

import { isLanguage } from './i18n.js';
import { parseCoordinates } from './geo.js';

const MAX_PLACES = 3;
const AUTO_LANGUAGE = 'auto';
const INTERNAL_KEYS = { language: 'last_language' };

const readString = (raw) => (typeof raw === 'string' ? raw.trim() : '');

/**
 * @description Normalize the raw config object from the host API.
 * @param {object} [rawConfig] - The raw config values.
 * @returns {object} `{ apiKey, places: [{ slot, house, coords, coordsText, invalid }], language }`;
 * a slot without a house nor coordinates is left out.
 * @example
 * normalizeConfig({ api_key: 'k', coords_1: '43.2965, 5.3698' });
 */
function normalizeConfig(rawConfig = {}) {
  const config = rawConfig ?? {};
  const places = [];
  for (let slot = 1; slot <= MAX_PLACES; slot += 1) {
    const house = readString(config[`house_${slot}`]) || null;
    const coordsText = readString(config[`coords_${slot}`]);
    const coords = coordsText ? parseCoordinates(coordsText) : null;
    if (house || coordsText) {
      places.push({ slot, house, coords, coordsText, invalid: Boolean(coordsText) && !coords });
    }
  }
  return {
    apiKey: readString(config.api_key),
    places,
    language: isLanguage(config.language) ? config.language : AUTO_LANGUAGE,
  };
}

/**
 * @description Read the stored language of the last request.
 * @param {object} [rawConfig] - The raw config values.
 * @param {string} fallback - The language to keep when nothing valid is stored.
 * @returns {string} The language.
 */
function readLanguage(rawConfig, fallback) {
  const language = (rawConfig ?? {})[INTERNAL_KEYS.language];
  return isLanguage(language) ? language : fallback;
}

export { MAX_PLACES, AUTO_LANGUAGE, INTERNAL_KEYS, normalizeConfig, readLanguage };
