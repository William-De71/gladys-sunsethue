// -----------------------------------------------------------------------------
// Scene events and scene action outputs of the Sunsethue integration.
//
// Triggers (keys are forever):
//   - `forecast_changed`    the forecast of the current sunrise or sunset
//                           changed class (`up`, `down`), or the next one
//                           took its place (`new`); filters: device, event
//                           type, quality, change;
//   - `magic_hour_started`  a golden hour or a blue hour starts; filters:
//                           device, kind, event type, quality.
// Every event carries `device` (the device external id: the value of the
// "Device" filter), `device_name` and a `summary` sentence. Values are
// scalars, texts cut at 1,000 characters, times in the local "HH:MM" of the
// house, quality -1 when there is no forecast.
//
// Action `get_forecast`: the forecast of a sunrise or sunset, today to the
// day after (read from memory: it costs no credit).
// -----------------------------------------------------------------------------

import { addDays } from './dates.js';
import { DAYS, dayOf, eventOn } from './forecast.js';
import { compassPoint } from './geo.js';
import { percent } from './quality.js';
import { classOf, qualityText, whenText, windowText } from './text.js';
import { idsOf, deviceName } from './device.js';
import { t } from './i18n.js';
import { localDay, localTime } from './time.js';

const TRIGGERS = {
  FORECAST_CHANGED: 'forecast_changed',
  MAGIC_HOUR_STARTED: 'magic_hour_started',
};
const SCENE_ACTIONS = { GET_FORECAST: 'get_forecast' };
const MAX_TEXT = 1000;
const clip = (value) => String(value ?? '').slice(0, MAX_TEXT);
const hhmm = (ms, timezone) => (typeof ms === 'number' ? localTime(ms, timezone) : '');

/**
 * @description The values every event of a place carries.
 * @param {object} gladys - The GladysIntegration instance.
 * @param {object} place - The place.
 * @param {string} language - The language.
 * @returns {object} `{ device, device_name }`.
 */
const placeValues = (gladys, place, language) => ({
  device: idsOf(gladys, place.id).device,
  device_name: deviceName(place, language),
});

/**
 * @description The values of an event of the forecast.
 * @param {object} event - The event.
 * @param {number} now - Now, in ms.
 * @param {string} timezone - IANA timezone.
 * @param {string} language - The language.
 * @returns {object} The flat values.
 */
function eventValues(event, now, timezone, language) {
  const key = classOf(event);
  return {
    event_type: event.type,
    day: dayOf(event, now, timezone) ?? '',
    date: localDay(new Date(event.time), timezone),
    time: hhmm(event.time, timezone),
    quality: key ? percent(event.quality) : -1,
    quality_class: key ?? '',
    quality_label: key ? t(`quality_${key}`, language) : '',
    cloud_cover: event.cloudCover === null ? -1 : percent(event.cloudCover),
    direction: event.direction === null ? -1 : Math.round(event.direction),
    direction_label:
      event.direction === null ? '' : t(`dir_${compassPoint(event.direction)}`, language),
    golden_hour_start: hhmm(event.golden?.start, timezone),
    golden_hour_end: hhmm(event.golden?.end, timezone),
    blue_hour_start: hhmm(event.blue?.start, timezone),
    blue_hour_end: hhmm(event.blue?.end, timezone),
  };
}

/**
 * @description The event of a changed forecast.
 * @param {object} gladys - The GladysIntegration instance.
 * @param {object} place - The place.
 * @param {{ event: object, change: string, previous: string|null }} change - From the tracker.
 * @param {{ now: number, timezone: string, language: string }} context - The context.
 * @returns {{ key: string, data: object }} The event.
 */
function forecastEvent(gladys, place, change, { now, timezone, language }) {
  const { event } = change;
  const words = {
    place: place.label,
    when: whenText(event, now, timezone, language),
    type: t(`typeLower_${event.type}`, language),
    time: hhmm(event.time, timezone),
    quality: qualityText(event, language, { lower: true }),
    previous: change.previous
      ? t(`quality_${change.previous}`, language).toLocaleLowerCase(language)
      : '',
  };
  const summaryKey = { new: 'summaryNew', up: 'summaryUp', down: 'summaryDown' }[change.change];
  return {
    key: TRIGGERS.FORECAST_CHANGED,
    data: {
      ...placeValues(gladys, place, language),
      ...eventValues(event, now, timezone, language),
      change: change.change,
      previous_class: change.previous ?? '',
      summary: clip(t(summaryKey, language, words)),
    },
  };
}

/**
 * @description The event of a magic hour that starts.
 * @param {object} gladys - The GladysIntegration instance.
 * @param {object} place - The place.
 * @param {{ kind: string, event: object, start: number, end: number }} window - The magic hour.
 * @param {{ now: number, timezone: string, language: string }} context - The context.
 * @returns {{ key: string, data: object }} The event.
 */
function magicEvent(gladys, place, window, { now, timezone, language }) {
  const { event } = window;
  const values = eventValues(event, now, timezone, language);
  return {
    key: TRIGGERS.MAGIC_HOUR_STARTED,
    data: {
      ...placeValues(gladys, place, language),
      kind: window.kind,
      kind_label: t(`kindTitle_${window.kind}`, language),
      starts_at: hhmm(window.start, timezone),
      ends_at: hhmm(window.end, timezone),
      event_type: values.event_type,
      event_time: values.time,
      quality: values.quality,
      quality_class: values.quality_class,
      quality_label: values.quality_label,
      cloud_cover: values.cloud_cover,
      summary: clip(
        t('summaryMagic', language, {
          place: place.label,
          kind: t(`kind_${window.kind}`, language),
          end: hhmm(window.end, timezone),
          type: t(`typeLower_${event.type}`, language),
          quality: qualityText(event, language, { lower: true }),
        }),
      ),
    },
  };
}

/**
 * @description The outputs of the get_forecast scene action.
 * @param {object} gladys - The GladysIntegration instance.
 * @param {object} snapshot - The snapshot of the place.
 * @param {object} fields - `{ event_type: 'sunrise'|'sunset', day: 'today'|'tomorrow'|'day_after' }`.
 * @param {{ now: number, timezone: string, language: string }} context - The context.
 * @returns {object} The outputs.
 */
function forecastOutputs(gladys, snapshot, fields, { now, timezone, language }) {
  const type = fields?.event_type === 'sunrise' ? 'sunrise' : 'sunset';
  const day = DAYS.includes(fields?.day) ? fields.day : 'today';
  const event = eventOn(snapshot.events, type, day, now, timezone);
  const place = snapshot.place;
  if (!event) {
    return {
      device_name: deviceName(place, language),
      available: false,
      date: addDays(localDay(new Date(now), timezone), DAYS.indexOf(day)),
      time: '',
      quality: -1,
      quality_class: '',
      quality_label: '',
      cloud_cover: -1,
      direction: -1,
      golden_hour_start: '',
      golden_hour_end: '',
      blue_hour_start: '',
      blue_hour_end: '',
      summary: clip(t('noForecast', language)),
    };
  }
  const values = eventValues(event, now, timezone, language);
  return {
    device_name: deviceName(place, language),
    available: Boolean(values.quality_class),
    date: values.date,
    time: values.time,
    quality: values.quality,
    quality_class: values.quality_class,
    quality_label: values.quality_label,
    cloud_cover: values.cloud_cover,
    direction: values.direction,
    golden_hour_start: values.golden_hour_start,
    golden_hour_end: values.golden_hour_end,
    blue_hour_start: values.blue_hour_start,
    blue_hour_end: values.blue_hour_end,
    summary: clip(
      t('summaryAction', language, {
        place: place.label,
        when: whenText(event, now, timezone, language),
        type: t(`typeLower_${event.type}`, language),
        time: values.time,
        quality: qualityText(event, language, { lower: true }),
        golden: windowText(event.golden, timezone),
        blue: windowText(event.blue, timezone),
      }),
    ),
  };
}

export { TRIGGERS, SCENE_ACTIONS, eventValues, forecastEvent, magicEvent, forecastOutputs };
