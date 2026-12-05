// -----------------------------------------------------------------------------
// The devices of the Sunsethue integration, offered on the Discovery screen.
//
// One device per place of the configuration, "Sunsethue <place>":
//   - sunset_quality   level-sensor / decimal, %, 0 to 100: the forecast
//                      quality of the current sunset (tonight's until its
//                      blue hour is over, then tomorrow's);
//   - sunrise_quality  level-sensor / decimal, %, 0 to 100: the same for the
//                      sunrise;
//   - forecast         text / text: both, as sentences ("Tonight, sunset at
//                      17:02: good (52 %).").
// Gladys has no "quality" category: `level-sensor` / `decimal` in % is its
// plain numeric level; a scene condition compares it (≥ 61: great or
// excellent).
//
// External ids are built on the selector of the house or on the coordinates
// (to about 100 m), never on a display name. Sunsethue has no push: the
// integration reads it on its own clock, so `should_poll` is false. Every
// feature is read-only. A value without a forecast is not published.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES as CATEGORIES,
  DEVICE_FEATURE_TYPES as TYPES,
  DEVICE_FEATURE_UNITS as UNITS,
} from '@gladysassistant/integration-sdk';
import { currentEvent } from './forecast.js';
import { percent } from './quality.js';
import { eventLine } from './text.js';
import { t } from './i18n.js';

const DEVICE_TYPE = 'place';

const FEATURE_KEYS = {
  SUNSET_QUALITY: 'sunset_quality',
  SUNRISE_QUALITY: 'sunrise_quality',
  FORECAST: 'forecast',
};

const qualityShape = {
  category: CATEGORIES.LEVEL_SENSOR,
  type: TYPES.SENSOR.DECIMAL,
  unit: UNITS.PERCENT,
  read_only: true,
  has_feedback: false,
  keep_history: true,
  min: 0,
  max: 100,
};

/**
 * @description The external ids of a place.
 * @param {object} gladys - The GladysIntegration instance.
 * @param {string} id - The place id.
 * @returns {{ device: string, feature: Function }} The ids.
 */
const idsOf = (gladys, id) => gladys.externalIds(DEVICE_TYPE, id);

/**
 * @description The place id a device (or feature) external id stands for.
 * @param {unknown} externalId - The external id.
 * @returns {string|null} The place id.
 * @example
 * placeIdFromExternalId('ext:sunsethue:place:house-main:forecast'); // -> 'house-main'
 */
function placeIdFromExternalId(externalId) {
  const match = /:place:([a-z0-9-]+)(?::[a-z_]+)?$/i.exec(String(externalId ?? ''));
  return match ? match[1].toLowerCase() : null;
}

/**
 * @description The forecast of a place as sentences, next event first.
 * @param {object} snapshot - The snapshot of the watcher.
 * @param {number} now - Now, in ms.
 * @param {string} timezone - IANA timezone.
 * @param {string} language - The language.
 * @returns {string|null} The sentences, null when no event is left.
 */
function forecastText(snapshot, now, timezone, language) {
  const events = ['sunrise', 'sunset']
    .map((type) => currentEvent(snapshot.events, type, now))
    .filter(Boolean)
    .sort((a, b) => a.time - b.time);
  if (events.length === 0) return null;
  return events.map((event) => eventLine(event, now, timezone, language)).join(' ');
}

const qualityOf = (snapshot, type, now) => {
  const event = currentEvent(snapshot.events, type, now);
  return event?.modelData ? percent(event.quality) : null;
};

const PLACE_FEATURES = [
  {
    key: FEATURE_KEYS.SUNSET_QUALITY,
    name: 'featureSunsetQuality',
    shape: qualityShape,
    state: (snapshot, { now }) => qualityOf(snapshot, 'sunset', now),
  },
  {
    key: FEATURE_KEYS.SUNRISE_QUALITY,
    name: 'featureSunriseQuality',
    shape: qualityShape,
    state: (snapshot, { now }) => qualityOf(snapshot, 'sunrise', now),
  },
  {
    key: FEATURE_KEYS.FORECAST,
    name: 'featureForecast',
    shape: {
      category: CATEGORIES.TEXT,
      type: TYPES.TEXT.TEXT,
      read_only: true,
      has_feedback: false,
      keep_history: false,
      min: 0,
      max: 0,
    },
    state: (snapshot, { now, timezone, language }) => {
      const text = forecastText(snapshot, now, timezone, language);
      return text === null ? null : { text };
    },
  },
];

/**
 * @description The name of a place device.
 * @param {object} place - The place.
 * @param {string} language - The language.
 * @returns {string} "Sunsethue Home".
 */
const deviceName = (place, language) => t('deviceName', language, { place: place.label });

/**
 * @description The device of a place.
 * @param {object} gladys - The GladysIntegration instance.
 * @param {object} place - The resolved place.
 * @param {string} [language] - Language of the names.
 * @returns {object} The discovered device.
 */
function buildPlaceDevice(gladys, place, language = 'en') {
  const ids = idsOf(gladys, place.id);
  return {
    name: deviceName(place, language),
    external_id: ids.device,
    should_poll: false,
    params: [
      { name: 'SUNSETHUE_LATITUDE', value: place.lat.toFixed(4) },
      { name: 'SUNSETHUE_LONGITUDE', value: place.lon.toFixed(4) },
    ],
    features: PLACE_FEATURES.map((spec) => ({
      name: t(spec.name, language),
      external_id: ids.feature(spec.key),
      ...spec.shape,
    })),
  };
}

/**
 * @description The states of a place (unknown values are left out).
 * @param {object} gladys - The GladysIntegration instance.
 * @param {object} snapshot - The snapshot.
 * @param {{ now: number, timezone: string, language: string }} context - Now, the timezone, the language.
 * @returns {Array<object>} The states.
 */
function buildPlaceStates(gladys, snapshot, context) {
  const ids = idsOf(gladys, snapshot.place.id);
  return PLACE_FEATURES.flatMap((spec) => {
    const value = spec.state(snapshot, context);
    const id = ids.feature(spec.key);
    if (value === null || value === undefined) return [];
    return typeof value === 'object'
      ? [{ device_feature_external_id: id, text: value.text }]
      : [{ device_feature_external_id: id, state: value }];
  });
}

export {
  DEVICE_TYPE,
  FEATURE_KEYS,
  PLACE_FEATURES,
  idsOf,
  placeIdFromExternalId,
  deviceName,
  forecastText,
  buildPlaceDevice,
  buildPlaceStates,
};
