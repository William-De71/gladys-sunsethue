// -----------------------------------------------------------------------------
// The quality of a sunrise or sunset, as Sunsethue defines it.
//
// The API gives `quality`, 0 to 1, and `quality_text`, one of five classes
// (documented in lower case, answered capitalized: "Poor"). The classes
// (keys forever, used by the scene triggers):
//   poor 0.00–0.20 · fair 0.21–0.40 · good 0.41–0.60 · great 0.61–0.80 ·
//   excellent 0.81–1.00
// The integration shows a percentage (quality × 100, rounded).
// -----------------------------------------------------------------------------

const QUALITIES = ['poor', 'fair', 'good', 'great', 'excellent'];
const UPPER_BOUNDS = [0.2, 0.4, 0.6, 0.8, 1];

// Semantic widget colors, from dull to remarkable.
const QUALITY_COLORS = {
  poor: 'neutral',
  fair: 'info',
  good: 'primary',
  great: 'success',
  excellent: 'success',
};

/**
 * @description The class of a quality: the text of the API when it is one of
 * the five, else the class of the number.
 * @param {unknown} text - `quality_text` ("Good", "good").
 * @param {unknown} quality - `quality`, 0 to 1.
 * @returns {string|null} poor … excellent; null when neither is usable.
 * @example
 * qualityClass('Great', 0.7); // -> 'great'
 */
function qualityClass(text, quality) {
  const key = typeof text === 'string' ? text.trim().toLowerCase() : '';
  if (QUALITIES.includes(key)) return key;
  if (typeof quality !== 'number' || !Number.isFinite(quality)) return null;
  const rounded = Math.round(quality * 100) / 100;
  const index = UPPER_BOUNDS.findIndex((bound) => rounded <= bound);
  return QUALITIES[index === -1 ? QUALITIES.length - 1 : index];
}

/**
 * @description The rank of a class, to compare two of them.
 * @param {string|null} key - poor … excellent.
 * @returns {number} 0 to 4, -1 when unknown.
 */
const qualityRank = (key) => QUALITIES.indexOf(key);

/**
 * @description A quality as a percentage.
 * @param {unknown} quality - 0 to 1.
 * @returns {number|null} 0 to 100, null when not a number.
 */
function percent(quality) {
  if (typeof quality !== 'number' || !Number.isFinite(quality)) return null;
  return Math.max(0, Math.min(100, Math.round(quality * 100)));
}

export { QUALITIES, QUALITY_COLORS, qualityClass, qualityRank, percent };
