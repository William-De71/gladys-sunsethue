// -----------------------------------------------------------------------------
// Texts of the integration, in English, French, German and Spanish (English
// fallback).
//
// The manifest carries its own labels; these are the texts the code writes at
// runtime: device and feature names, widget contents, scene summaries, status
// and results of the Configuration screen. The five quality classes follow
// Sunsethue (poor, fair, good, great, excellent).
// -----------------------------------------------------------------------------

const LANGUAGES = ['en', 'fr', 'de', 'es'];

// 16-point compass, keys of src/geo.js (n … nnw).
const COMPASS_LABELS = {
  en: [
    'N',
    'NNE',
    'NE',
    'ENE',
    'E',
    'ESE',
    'SE',
    'SSE',
    'S',
    'SSW',
    'SW',
    'WSW',
    'W',
    'WNW',
    'NW',
    'NNW',
  ],
  fr: [
    'N',
    'NNE',
    'NE',
    'ENE',
    'E',
    'ESE',
    'SE',
    'SSE',
    'S',
    'SSO',
    'SO',
    'OSO',
    'O',
    'ONO',
    'NO',
    'NNO',
  ],
  de: [
    'N',
    'NNO',
    'NO',
    'ONO',
    'O',
    'OSO',
    'SO',
    'SSO',
    'S',
    'SSW',
    'SW',
    'WSW',
    'W',
    'WNW',
    'NW',
    'NNW',
  ],
  es: [
    'N',
    'NNE',
    'NE',
    'ENE',
    'E',
    'ESE',
    'SE',
    'SSE',
    'S',
    'SSO',
    'SO',
    'OSO',
    'O',
    'ONO',
    'NO',
    'NNO',
  ],
};
const COMPASS_KEYS = [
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

const TEXTS = {
  // qualities, events, magic hours
  quality_poor: { en: 'Poor', fr: 'Médiocre', de: 'Schwach', es: 'Pobre' },
  quality_fair: { en: 'Fair', fr: 'Moyen', de: 'Mäßig', es: 'Regular' },
  quality_good: { en: 'Good', fr: 'Bon', de: 'Gut', es: 'Bueno' },
  quality_great: { en: 'Great', fr: 'Très bon', de: 'Sehr gut', es: 'Muy bueno' },
  quality_excellent: { en: 'Excellent', fr: 'Exceptionnel', de: 'Hervorragend', es: 'Excelente' },
  type_sunrise: { en: 'Sunrise', fr: 'Lever de soleil', de: 'Sonnenaufgang', es: 'Amanecer' },
  type_sunset: {
    en: 'Sunset',
    fr: 'Coucher de soleil',
    de: 'Sonnenuntergang',
    es: 'Puesta de sol',
  },
  typeShort_sunrise: { en: 'Sunrise', fr: 'Lever', de: 'Aufgang', es: 'Salida' },
  typeShort_sunset: { en: 'Sunset', fr: 'Coucher', de: 'Untergang', es: 'Puesta' },
  typeLower_sunrise: { en: 'sunrise', fr: 'lever de soleil', de: 'Sonnenaufgang', es: 'amanecer' },
  typeLower_sunset: {
    en: 'sunset',
    fr: 'coucher de soleil',
    de: 'Sonnenuntergang',
    es: 'puesta de sol',
  },
  kind_golden_hour: {
    en: 'golden hour',
    fr: 'heure dorée',
    de: 'goldene Stunde',
    es: 'hora dorada',
  },
  kind_blue_hour: { en: 'blue hour', fr: 'heure bleue', de: 'blaue Stunde', es: 'hora azul' },
  kindTitle_golden_hour: {
    en: 'Golden hour',
    fr: 'Heure dorée',
    de: 'Goldene Stunde',
    es: 'Hora dorada',
  },
  kindTitle_blue_hour: { en: 'Blue hour', fr: 'Heure bleue', de: 'Blaue Stunde', es: 'Hora azul' },
  when_sunrise_today: { en: 'This morning', fr: 'Ce matin', de: 'Heute Morgen', es: 'Esta mañana' },
  when_sunset_today: { en: 'Tonight', fr: 'Ce soir', de: 'Heute Abend', es: 'Esta tarde' },
  when_sunrise_tomorrow: {
    en: 'Tomorrow morning',
    fr: 'Demain matin',
    de: 'Morgen früh',
    es: 'Mañana temprano',
  },
  when_sunset_tomorrow: {
    en: 'Tomorrow evening',
    fr: 'Demain soir',
    de: 'Morgen Abend',
    es: 'Mañana por la tarde',
  },
  when_sunrise_other: {
    en: '{day}, morning',
    fr: '{day} matin',
    de: '{day} früh',
    es: '{day}, amanecer',
  },
  when_sunset_other: {
    en: '{day}, evening',
    fr: '{day} soir',
    de: '{day} Abend',
    es: '{day}, tarde',
  },
  noForecastWord: {
    en: 'no forecast',
    fr: 'pas de prévision',
    de: 'keine Vorhersage',
    es: 'sin previsión',
  },
  qualityPercent: {
    en: '{quality} ({percent} %)',
    fr: '{quality} ({percent} %)',
    de: '{quality} ({percent} %)',
    es: '{quality} ({percent} %)',
  },

  // device
  deviceName: {
    en: 'Sunsethue {place}',
    fr: 'Sunsethue {place}',
    de: 'Sunsethue {place}',
    es: 'Sunsethue {place}',
  },
  featureSunsetQuality: {
    en: 'Next sunset quality',
    fr: 'Qualité du prochain coucher de soleil',
    de: 'Qualität des nächsten Sonnenuntergangs',
    es: 'Calidad de la próxima puesta de sol',
  },
  featureSunriseQuality: {
    en: 'Next sunrise quality',
    fr: 'Qualité du prochain lever de soleil',
    de: 'Qualität des nächsten Sonnenaufgangs',
    es: 'Calidad del próximo amanecer',
  },
  featureForecast: { en: 'Forecast', fr: 'Prévision', de: 'Vorhersage', es: 'Previsión' },
  eventLine: {
    en: '{when}, {type} at {time}: {quality}.',
    fr: '{when}, {type} à {time} : {quality}.',
    de: '{when}, {type} um {time}: {quality}.',
    es: '{when}, {type} a las {time}: {quality}.',
  },

  // scenes
  summaryNew: {
    en: '{place}: {when}, {type} at {time}, forecast {quality}.',
    fr: '{place} : {when}, {type} à {time}, prévu {quality}.',
    de: '{place}: {when}, {type} um {time}, Vorhersage {quality}.',
    es: '{place}: {when}, {type} a las {time}, previsión {quality}.',
  },
  summaryUp: {
    en: '{place}: {when}, the {type} gets better: {quality}, was {previous}.',
    fr: '{place} : {when}, le {type} s’annonce mieux : {quality}, contre {previous} avant.',
    de: '{place}: {when}, der {type} wird besser: {quality}, vorher {previous}.',
    es: '{place}: {when}, mejora la previsión del {type}: {quality}, antes {previous}.',
  },
  summaryDown: {
    en: '{place}: {when}, the {type} gets worse: {quality}, was {previous}.',
    fr: '{place} : {when}, le {type} s’annonce moins bien : {quality}, contre {previous} avant.',
    de: '{place}: {when}, der {type} wird schlechter: {quality}, vorher {previous}.',
    es: '{place}: {when}, empeora la previsión del {type}: {quality}, antes {previous}.',
  },
  summaryMagic: {
    en: '{place}: the {kind} starts, until {end} ({type} {quality}).',
    fr: '{place} : début de l’{kind}, jusqu’à {end} ({type} {quality}).',
    de: '{place}: Die {kind} beginnt, bis {end} ({type} {quality}).',
    es: '{place}: empieza la {kind}, hasta las {end} ({type} {quality}).',
  },
  summaryAction: {
    en: '{place}: {when}, {type} at {time}: {quality}. Golden hour {golden}, blue hour {blue}.',
    fr: '{place} : {when}, {type} à {time} : {quality}. Heure dorée {golden}, heure bleue {blue}.',
    de: '{place}: {when}, {type} um {time}: {quality}. Goldene Stunde {golden}, blaue Stunde {blue}.',
    es: '{place}: {when}, {type} a las {time}: {quality}. Hora dorada {golden}, hora azul {blue}.',
  },

  // widgets
  qualityWord: { en: 'Quality', fr: 'Qualité', de: 'Qualität', es: 'Calidad' },
  cloudsWord: { en: 'Clouds', fr: 'Nuages', de: 'Wolken', es: 'Nubes' },
  directionWord: { en: 'Direction', fr: 'Direction', de: 'Richtung', es: 'Dirección' },
  nextHeading: {
    en: '{when} · {quality}',
    fr: '{when} · {quality}',
    de: '{when} · {quality}',
    es: '{when} · {quality}',
  },
  nextCaption: {
    en: '{type} at {time} · {place} · Sunsethue forecast',
    fr: '{type} à {time} · {place} · prévision Sunsethue',
    de: '{type} um {time} · {place} · Sunsethue',
    es: '{type} a las {time} · {place} · previsión Sunsethue',
  },
  outlookHeading: {
    en: 'Best: {when}',
    fr: 'Le plus beau : {when}',
    de: 'Am schönsten: {when}',
    es: 'El mejor: {when}',
  },
  outlookNone: {
    en: 'No forecast yet',
    fr: 'Pas encore de prévision',
    de: 'Noch keine Vorhersage',
    es: 'Aún sin previsión',
  },
  outlookCaption: {
    en: '{place} · Sunsethue forecasts',
    fr: '{place} · prévisions Sunsethue',
    de: '{place} · Sunsethue-Vorhersagen',
    es: '{place} · previsiones Sunsethue',
  },
  noForecast: {
    en: 'No forecast for this place: Sunsethue covers latitudes from 55° S to 70° N, three days ahead.',
    fr: 'Pas de prévision pour ce lieu : Sunsethue couvre les latitudes de 55° S à 70° N, trois jours à l’avance.',
    de: 'Keine Vorhersage für diesen Ort: Sunsethue deckt die Breiten von 55° S bis 70° N ab, drei Tage im Voraus.',
    es: 'Sin previsión para este lugar: Sunsethue cubre las latitudes de 55° S a 70° N, con tres días de antelación.',
  },
  notReadYet: {
    en: 'Sunsethue has not been read yet. Wait a minute.',
    fr: 'Sunsethue n’a pas encore été lu. Patientez une minute.',
    de: 'Sunsethue wurde noch nicht gelesen. Bitte eine Minute warten.',
    es: 'Sunsethue aún no se ha leído. Espere un minuto.',
  },

  // status and configuration screen
  noPlace: {
    en: 'Choose a house or type coordinates in the configuration.',
    fr: 'Choisissez une maison ou saisissez des coordonnées dans la configuration.',
    de: 'Wählen Sie in der Konfiguration ein Haus oder geben Sie Koordinaten ein.',
    es: 'Elija una casa o escriba coordenadas en la configuración.',
  },
  noKey: {
    en: 'Type your Sunsethue API key in the configuration.',
    fr: 'Saisissez votre clé d’API Sunsethue dans la configuration.',
    de: 'Geben Sie Ihren Sunsethue-API-Schlüssel in der Konfiguration ein.',
    es: 'Escriba su clave de API de Sunsethue en la configuración.',
  },
  statusConnected: {
    en: 'Sunsethue read for {places} place(s).',
    fr: 'Sunsethue lu pour {places} lieu(x).',
    de: 'Sunsethue für {places} Ort(e) gelesen.',
    es: 'Sunsethue leído para {places} lugar(es).',
  },
  statusCredits: {
    en: '{used} of {quota} credits used today.',
    fr: '{used} crédits utilisés sur {quota} aujourd’hui.',
    de: '{used} von {quota} Credits heute verbraucht.',
    es: '{used} de {quota} créditos usados hoy.',
  },
  statusPartial: {
    en: 'Sunsethue read for {places} place(s), {failed} not: {problem}',
    fr: 'Sunsethue lu pour {places} lieu(x), {failed} non : {problem}',
    de: 'Sunsethue für {places} Ort(e) gelesen, {failed} nicht: {problem}',
    es: 'Sunsethue leído para {places} lugar(es), {failed} no: {problem}',
  },
  statusKeyRefused: {
    en: 'Sunsethue refuses the API key: check it in the configuration (one key per account, a new one replaces the old).',
    fr: 'Sunsethue refuse la clé d’API : vérifiez-la dans la configuration (une clé par compte, une nouvelle remplace l’ancienne).',
    de: 'Sunsethue lehnt den API-Schlüssel ab: Prüfen Sie ihn in der Konfiguration (ein Schlüssel pro Konto, ein neuer ersetzt den alten).',
    es: 'Sunsethue rechaza la clave de API: revísela en la configuración (una clave por cuenta, una nueva sustituye a la anterior).',
  },
  statusQuota: {
    en: 'The Sunsethue credits of the day are used up: next reading after midnight UTC.',
    fr: 'Les crédits Sunsethue du jour sont épuisés : prochaine lecture après minuit UTC.',
    de: 'Die Sunsethue-Credits des Tages sind aufgebraucht: nächste Abfrage nach Mitternacht UTC.',
    es: 'Los créditos de Sunsethue del día se han agotado: próxima lectura tras la medianoche UTC.',
  },
  statusRejected: {
    en: 'Sunsethue refused the request for {place}: check its coordinates.',
    fr: 'Sunsethue a refusé la demande pour {place} : vérifiez ses coordonnées.',
    de: 'Sunsethue hat die Anfrage für {place} abgelehnt: Prüfen Sie die Koordinaten.',
    es: 'Sunsethue rechazó la solicitud para {place}: revise sus coordenadas.',
  },
  statusUnreachable: {
    en: 'Sunsethue cannot be reached: check the internet connection of Gladys.',
    fr: 'Sunsethue est injoignable : vérifiez la connexion internet de Gladys.',
    de: 'Sunsethue ist nicht erreichbar: Prüfen Sie die Internetverbindung von Gladys.',
    es: 'No se puede contactar con Sunsethue: revise la conexión a internet de Gladys.',
  },
  statusUnavailable: {
    en: 'Sunsethue is unavailable for now: a new try in 30 minutes.',
    fr: 'Sunsethue est indisponible pour le moment : nouvel essai dans 30 minutes.',
    de: 'Sunsethue ist im Moment nicht verfügbar: neuer Versuch in 30 Minuten.',
    es: 'Sunsethue no está disponible por ahora: nuevo intento en 30 minutos.',
  },
  statusUnexpected: {
    en: 'Sunsethue gave an unexpected answer: a new try in 30 minutes.',
    fr: 'Sunsethue a donné une réponse inattendue : nouvel essai dans 30 minutes.',
    de: 'Sunsethue hat unerwartet geantwortet: neuer Versuch in 30 Minuten.',
    es: 'Sunsethue dio una respuesta inesperada: nuevo intento en 30 minutos.',
  },
  statusHouseNotLocated: {
    en: 'The house {house} has no position: set it in Settings > Houses.',
    fr: 'La maison {house} n’a pas de position : renseignez-la dans Paramètres > Maisons.',
    de: 'Das Haus {house} hat keine Position: Legen Sie sie unter Einstellungen > Häuser fest.',
    es: 'La casa {house} no tiene ubicación: indíquela en Ajustes > Casas.',
  },
  statusCoordsInvalid: {
    en: 'Coordinates not understood: {coords}. Write them as "43.2965, 5.3698".',
    fr: 'Coordonnées non comprises : {coords}. Écrivez-les sous la forme « 43.2965, 5.3698 ».',
    de: 'Koordinaten nicht verstanden: {coords}. Schreiben Sie sie als „43.2965, 5.3698“.',
    es: 'Coordenadas no entendidas: {coords}. Escríbalas como «43.2965, 5.3698».',
  },
  checkPlace: {
    en: '{place}: {situation}',
    fr: '{place} : {situation}',
    de: '{place}: {situation}',
    es: '{place}: {situation}',
  },
};

for (const language of LANGUAGES) {
  COMPASS_KEYS.forEach((key, index) => {
    TEXTS[`dir_${key}`] = {
      ...(TEXTS[`dir_${key}`] ?? {}),
      [language]: COMPASS_LABELS[language][index],
    };
  });
}

/**
 * @description True for a language of the integration.
 * @param {unknown} language - The language.
 * @returns {boolean} True when known.
 */
const isLanguage = (language) => LANGUAGES.includes(language);

/**
 * @description A text in a language, with its {placeholders} replaced.
 * @param {string} key - The TEXTS key.
 * @param {string} language - The language (English when unknown).
 * @param {object} [values] - The substitutions.
 * @returns {string} The text.
 */
function t(key, language, values = {}) {
  const entry = TEXTS[key];
  if (!entry) return key;
  const template = entry[language] ?? entry.en;
  return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
}

/**
 * @description The text in every language, for a multi-language message.
 * @param {string} key - The TEXTS key.
 * @param {object|Function} [values] - The substitutions, or `(language) => values`.
 * @returns {{ en: string, fr: string, de: string, es: string }} The message.
 */
function all(key, values = {}) {
  return Object.fromEntries(
    LANGUAGES.map((language) => [
      language,
      t(key, language, typeof values === 'function' ? values(language) : values),
    ]),
  );
}

/**
 * @description Truncate a text to a bound, with an ellipsis.
 * @param {string} value - The text.
 * @param {number} max - The bound.
 * @returns {string} The text.
 */
function clip(value, max) {
  const text = String(value ?? '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

const locale = (language) => (isLanguage(language) ? language : 'en');

/**
 * @description A calendar day: "Tuesday, April 28" (long), "Thu, Apr 30" (short).
 * @param {string} iso - YYYY-MM-DD.
 * @param {string} language - The language.
 * @param {'long'|'short'} [style] - The style.
 * @returns {string} The text.
 */
function formatDay(iso, language, style = 'long') {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(language), {
    weekday: style,
    day: 'numeric',
    month: style,
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * @description A calendar day without its weekday: "Nov 24", "24 nov.".
 * @param {string} iso - YYYY-MM-DD.
 * @param {string} language - The language.
 * @returns {string} The text.
 */
function formatDate(iso, language) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(language), {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export { LANGUAGES, TEXTS, isLanguage, t, all, clip, formatDay, formatDate };
