// -----------------------------------------------------------------------------
// The words of an event, shared by the device, the scenes and the widgets:
// "Tonight", "Tomorrow morning", "Thu 4, evening"; "Good (52 %)"; the local
// time of the house.
// -----------------------------------------------------------------------------

import { dayOf } from './forecast.js';
import { percent, qualityClass } from './quality.js';
import { t, formatDay } from './i18n.js';
import { localDay, localTime } from './time.js';

/**
 * @description When an event happens, from the house: "Tonight", "Tomorrow morning", "Thu 4, evening".
 * @param {object} event - The event.
 * @param {number} now - Now, in ms.
 * @param {string} timezone - IANA timezone.
 * @param {string} language - The language.
 * @returns {string} The words.
 */
function whenText(event, now, timezone, language) {
  const day = dayOf(event, now, timezone);
  if (day === 'today' || day === 'tomorrow') return t(`when_${event.type}_${day}`, language);
  return t(`when_${event.type}_other`, language, {
    day: formatDay(localDay(new Date(event.time), timezone), language, 'short'),
  });
}

/**
 * @description The class of an event with a forecast.
 * @param {object} event - The event.
 * @returns {string|null} poor … excellent; null without a forecast.
 */
const classOf = (event) =>
  event?.modelData ? qualityClass(event.qualityText, event.quality) : null;

/**
 * @description The quality of an event in words: "Good (52 %)", "no forecast".
 * @param {object} event - The event.
 * @param {string} language - The language.
 * @param {object} [options] - `{ lower }`: in a sentence.
 * @returns {string} The words.
 */
function qualityText(event, language, { lower = false } = {}) {
  const key = classOf(event);
  if (!key) return t('noForecastWord', language);
  const word = t(`quality_${key}`, language);
  return t('qualityPercent', language, {
    quality: lower ? word.toLocaleLowerCase(language) : word,
    percent: percent(event.quality),
  });
}

/**
 * @description A window as "16:40–17:15", or "–".
 * @param {{ start: number, end: number }|null} window - The window.
 * @param {string} timezone - IANA timezone.
 * @returns {string} The text.
 */
const windowText = (window, timezone) =>
  window ? `${localTime(window.start, timezone)}–${localTime(window.end, timezone)}` : '–';

/**
 * @description One event as a sentence: "Tonight, sunset at 17:02: good (52 %)."
 * @param {object} event - The event.
 * @param {number} now - Now, in ms.
 * @param {string} timezone - IANA timezone.
 * @param {string} language - The language.
 * @returns {string} The sentence.
 */
function eventLine(event, now, timezone, language) {
  return t('eventLine', language, {
    when: whenText(event, now, timezone, language),
    type: t(`typeLower_${event.type}`, language),
    time: localTime(event.time, timezone),
    quality: qualityText(event, language, { lower: true }),
  });
}

export { whenText, classOf, qualityText, windowText, eventLine };
