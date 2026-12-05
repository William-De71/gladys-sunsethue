// -----------------------------------------------------------------------------
// Dashboard widgets of the Sunsethue integration (pure functions, reused by
// docs/illustrations/gen.mjs).
//
//   - `next_event`  the current sunset (or sunrise, or whichever comes
//                   first) of a place: its quality as a gauge, the time,
//                   the golden and blue hours, the clouds, the direction
//                   (settings `device`, `event`);
//   - `outlook`     the six sunrises and sunsets of the next three days, the
//                   best one in the heading (setting `device`).
//
// Both name Sunsethue in their caption: its terms ask for a reference to
// Sunsethue wherever its data is shown. Budget of the `next_event` card:
// 2 texts, 6 tiles (the gauge and 5 values).
// -----------------------------------------------------------------------------

import { currentEvent, endOf } from './forecast.js';
import { compassPoint } from './geo.js';
import { QUALITY_COLORS, percent, qualityRank } from './quality.js';
import { classOf, whenText } from './text.js';
import { clip, t } from './i18n.js';
import { localTime } from './time.js';

const WIDGETS = { NEXT_EVENT: 'next_event', OUTLOOK: 'outlook' };
const EVENTS = ['sunset', 'sunrise', 'next'];

/**
 * @description A content made of one message (nothing read yet, no place…).
 * @param {string} text - The message.
 * @param {number} [ttl] - Cache duration.
 * @returns {object} The content.
 */
const messageContent = (text, ttl = 300) => ({
  ttl_seconds: ttl,
  components: [{ type: 'text', variant: 'body', text: clip(text, 300) }],
});

/**
 * @description How long a content stays true: until the next minute an
 * event, a magic hour or the forecast changes, 10 minutes at most.
 * @param {Array<object>} events - The events shown.
 * @param {number} now - Now, in ms.
 * @returns {number} Seconds, 60 to 600.
 */
function ttlFor(events, now) {
  const moments = events
    .flatMap((event) => [
      event.time,
      endOf(event),
      event.golden?.start,
      event.golden?.end,
      event.blue?.start,
      event.blue?.end,
    ])
    .filter((ms) => typeof ms === 'number' && ms > now);
  const next = moments.length > 0 ? Math.min(...moments) : now + 600000;
  return Math.max(60, Math.min(600, Math.ceil((next - now) / 1000) + 5));
}

// A tile is narrow: the start of a magic hour only (the scenes get both ends).
const start = (window, timezone) => (window ? localTime(window.start, timezone) : '–');

/**
 * @description The `next_event` widget.
 * @param {object} options - Options.
 * @param {object} options.snapshot - The snapshot of the place.
 * @param {number} options.now - Now, in ms.
 * @param {string} options.timezone - IANA timezone.
 * @param {string} options.language - The language.
 * @param {object} [options.settings] - `{ event: 'sunset'|'sunrise'|'next' }`.
 * @returns {object} The content.
 */
function buildNextEventWidget({ snapshot, now, timezone, language, settings = {} }) {
  const which = EVENTS.includes(settings.event) ? settings.event : 'sunset';
  const event = currentEvent(snapshot.events, which, now);
  if (!event) return messageContent(t('noForecast', language), 1800);
  const key = classOf(event);
  const when = whenText(event, now, timezone, language);
  const heading = t('nextHeading', language, {
    when,
    quality: key ? t(`quality_${key}`, language) : t('noForecastWord', language),
  });
  const components = [
    { type: 'text', variant: 'heading', text: clip(heading, 40) },
    {
      type: 'text',
      variant: 'caption',
      text: clip(
        t('nextCaption', language, {
          type: t(`type_${event.type}`, language),
          time: localTime(event.time, timezone),
          place: snapshot.place.label,
        }),
        80,
      ),
    },
  ];
  if (key) {
    components.push({
      type: 'gauge',
      value: percent(event.quality),
      min: 0,
      max: 100,
      unit: '%',
      label: clip(t('qualityWord', language), 24),
      color: QUALITY_COLORS[key],
    });
  }
  components.push(
    {
      type: 'value',
      value: localTime(event.time, timezone),
      label: clip(t(`typeShort_${event.type}`, language), 24),
      icon: event.type,
    },
    {
      type: 'value',
      value: start(event.golden, timezone),
      label: clip(t('kindTitle_golden_hour', language), 24),
      icon: 'sun',
      color: 'warning',
    },
    {
      type: 'value',
      value: start(event.blue, timezone),
      label: clip(t('kindTitle_blue_hour', language), 24),
      icon: 'moon',
      color: 'info',
    },
  );
  if (event.cloudCover !== null) {
    components.push({
      type: 'value',
      value: percent(event.cloudCover),
      unit: '%',
      label: clip(t('cloudsWord', language), 24),
      icon: 'cloud',
    });
  }
  if (event.direction !== null) {
    components.push({
      type: 'value',
      value: t(`dir_${compassPoint(event.direction)}`, language),
      label: clip(t('directionWord', language), 24),
      icon: 'compass',
    });
  }
  return { ttl_seconds: ttlFor([event], now), components };
}

/**
 * @description The `outlook` widget.
 * @param {object} options - Options.
 * @param {object} options.snapshot - The snapshot of the place.
 * @param {number} options.now - Now, in ms.
 * @param {string} options.timezone - IANA timezone.
 * @param {string} options.language - The language.
 * @returns {object} The content.
 */
function buildOutlookWidget({ snapshot, now, timezone, language }) {
  const events = (snapshot.events ?? []).filter((event) => endOf(event) > now).slice(0, 6);
  if (events.length === 0) return messageContent(t('noForecast', language), 1800);
  const rated = events.filter((event) => classOf(event));
  const best = rated.reduce(
    (top, event) => (!top || event.quality > top.quality ? event : top),
    null,
  );
  const heading = best
    ? t('outlookHeading', language, { when: whenText(best, now, timezone, language) })
    : t('outlookNone', language);
  return {
    ttl_seconds: ttlFor(events, now),
    components: [
      { type: 'text', variant: 'heading', text: clip(heading, 40) },
      {
        type: 'text',
        variant: 'caption',
        text: clip(t('outlookCaption', language, { place: snapshot.place.label }), 80),
      },
      {
        type: 'status',
        items: events.map((event) => {
          const key = classOf(event);
          return {
            icon: event.type,
            label: clip(
              `${whenText(event, now, timezone, language)} · ${localTime(event.time, timezone)}`,
              40,
            ),
            value: clip(
              key
                ? `${t(`quality_${key}`, language)} · ${percent(event.quality)} %`
                : t('noForecastWord', language),
              40,
            ),
            color: key ? QUALITY_COLORS[key] : 'neutral',
          };
        }),
      },
    ],
  };
}

export {
  WIDGETS,
  EVENTS,
  messageContent,
  ttlFor,
  buildNextEventWidget,
  buildOutlookWidget,
  qualityRank,
};
