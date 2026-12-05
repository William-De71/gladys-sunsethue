// -----------------------------------------------------------------------------
// Places and directions (pure functions).
//
//   - a place is a house of Gladys (its latitude and longitude) or
//     coordinates typed by hand ("43.2965, 5.3698");
//   - the id of a place, the key of its device (forever);
//   - the direction of the sun at a sunrise or sunset (degrees from north)
//     on a 16-point compass (keys forever: n, nne, ne … nnw).
// -----------------------------------------------------------------------------

const COMPASS = [
  'n',
  'nne',
  'ne',
  'ene',
  'e',
  'ese',
  'se',
  'sse',
  's',
  'ssw',
  'sw',
  'wsw',
  'w',
  'wnw',
  'nw',
  'nnw',
];

/**
 * @description Read coordinates typed by hand: "43.2965, 5.3698",
 * "43.2965 5.3698", "43,2965; 5,3698".
 * @param {unknown} raw - The text.
 * @returns {{ lat: number, lon: number }|null} The point, null when unreadable.
 */
function parseCoordinates(raw) {
  const text = String(raw ?? '').trim();
  const match =
    /^(-?\d{1,2}(?:[.,]\d+)?)\s*[;,\s]\s*(-?\d{1,3}(?:[.,]\d+)?)$/.exec(text) ??
    /^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(text);
  if (!match) return null;
  const lat = Number(match[1].replace(',', '.'));
  const lon = Number(match[2].replace(',', '.'));
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

/**
 * @description The id of a place: the selector of its house, or its
 * coordinates to about 100 m ("point-n43297-e5370").
 * @param {{ house?: string|null, lat: number, lon: number }} place - The place.
 * @returns {string} The id (lower case letters, digits, hyphens).
 */
function placeId(place) {
  if (place.house) {
    return `house-${String(place.house)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .slice(0, 60)}`;
  }
  const part = (value, plus, minus) =>
    `${value < 0 ? minus : plus}${Math.round(Math.abs(value) * 1000)}`;
  return `point-${part(place.lat, 'n', 's')}-${part(place.lon, 'e', 'w')}`;
}

/**
 * @description A direction in degrees on the 16-point compass.
 * @param {number} degrees - 0 to 360, from north, clockwise.
 * @returns {string|null} n, nne, ne … nnw; null when not a number.
 * @example
 * compassPoint(242.4); // -> 'wsw'
 */
function compassPoint(degrees) {
  if (typeof degrees !== 'number' || !Number.isFinite(degrees)) return null;
  const normalized = ((degrees % 360) + 360) % 360;
  return COMPASS[Math.round(normalized / 22.5) % 16];
}

export { COMPASS, parseCoordinates, placeId, compassPoint };
