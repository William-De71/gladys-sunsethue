// Builds the widget contents of the illustrations with the integration's own
// code: node gen.mjs <repo> <out.json> (run by render.sh)
//
// The two cards of a house in Paris, from the forecast of the tests
// (test/fixtures/forecast-paris.json, in the documented format of Sunsethue,
// values made up) through the real parser (src/sunsethue-api.js) and the real
// widget builders (src/widgets.js), on 5 December 2026 at 14:00 in Paris:
//   - "Sunset forecast": tonight's sunset;
//   - "Three-day outlook": the coming sunrises and sunsets.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [repo, out] = process.argv.slice(2);
const load = (path) => import(pathToFileURL(`${repo}/${path}`).href);
const { buildNextEventWidget, buildOutlookWidget } = await load('src/widgets.js');
const { parseForecast } = await load('src/sunsethue-api.js');
const { LANGUAGES } = await load('src/i18n.js');
const { FORECAST, NOW, PARIS } = await load('test/helpers/fixtures.js');
const manifest = JSON.parse(readFileSync(`${repo}/gladys-assistant-integration.json`, 'utf8'));

const PLACE_NAMES = { en: 'Home', fr: 'Maison', de: 'Zuhause', es: 'Casa' };
const contents = {};
for (const language of LANGUAGES) {
  const snapshot = {
    place: { id: 'house-main', label: PLACE_NAMES[language], ...PARIS },
    events: parseForecast(FORECAST).events,
  };
  const context = { snapshot, now: NOW, timezone: 'Europe/Paris', language };
  contents[language] = {
    next_event: buildNextEventWidget({ ...context, settings: { event: 'sunset' } }),
    outlook: buildOutlookWidget(context),
  };
}
const widgets = Object.fromEntries(
  manifest.widgets.map((w) => [w.key, { icon: w.icon, label: w.label }]),
);
writeFileSync(out, JSON.stringify({ now: NOW, widgets, contents }));
