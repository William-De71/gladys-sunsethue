// The manifest, tied to the code: type, versions, permissions, store limits,
// and every key users store (they are forever: this test lists them on
// purpose, a change here needs a migration).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { TRIGGERS, SCENE_ACTIONS } from '../src/events.js';
import { DAYS, KINDS, TYPES } from '../src/forecast.js';
import { ACTIONS } from '../src/app.js';
import { WIDGETS, EVENTS } from '../src/widgets.js';
import { AUTO_LANGUAGE, MAX_PLACES } from '../src/config.js';
import { QUALITIES } from '../src/quality.js';
import { LANGUAGES } from '../src/i18n.js';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const manifest = read('../gladys-assistant-integration.json');
const pkg = read('../package.json');
const byKey = (list) => new Map(list.map((entry) => [entry.key, entry]));
const values = (field) => field.options.map((option) => option.value);
const keys = (list) => list.map((entry) => entry.key);

test('a device integration, in lockstep with package.json, at 0.x until 1.0.0 is decided', () => {
  assert.equal(manifest.type, 'device');
  assert.equal(manifest.name, 'Sunsethue');
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.docker_image, `ghcr.io/william-de71/gladys-sunsethue:${pkg.version}`);
  assert.equal(
    manifest.cover_image,
    'https://raw.githubusercontent.com/William-De71/gladys-sunsethue/main/cover.jpg',
  );
  assert.equal(pkg.license, 'Apache-2.0');
  assert.equal(manifest.gladys_version, '>=5.3.0');
  assert.deepEqual(manifest.categories, ['environment', 'leisure']);
  assert.equal(manifest.countries, undefined, 'Sunsethue covers 55° S to 70° N');
});

test('cloud only, the houses as only permission, Sunsethue as only server', () => {
  assert.deepEqual(manifest.transports, ['cloud']);
  assert.equal(manifest.location, true);
  for (const key of ['network_wake', 'containers', 'network_discovery', 'webhooks']) {
    assert.equal(manifest[key], undefined, key);
  }
  assert.match(source('../src/sunsethue-api.js'), /'https:\/\/api\.sunsethue\.com'/);
  for (const file of [
    'app',
    'watcher',
    'tracker',
    'device',
    'events',
    'widgets',
    'geo',
    'quality',
    'forecast',
    'text',
    'config',
  ]) {
    assert.doesNotMatch(source(`../src/${file}.js`), /fetch\(|https:\/\//, file);
  }
});

test('the API key is a secret, never shown in a widget setting', () => {
  const config = byKey(manifest.config_schema);
  assert.equal(config.get('api_key').type, 'secret');
  assert.equal(config.get('api_key').required, true);
});

test('the keys users store', () => {
  assert.deepEqual(keys(manifest.config_schema), [
    'intro',
    'api_key',
    'places',
    'house_1',
    'coords_1',
    'place_2_section',
    'house_2',
    'coords_2',
    'place_3_section',
    'house_3',
    'coords_3',
    'options',
    'language',
  ]);
  assert.equal(MAX_PLACES, 3);
  assert.deepEqual(keys(manifest.actions), Object.values(ACTIONS));
  assert.deepEqual(keys(manifest.widgets), Object.values(WIDGETS));
  assert.deepEqual(keys(manifest.scene_triggers), Object.values(TRIGGERS));
  assert.deepEqual(keys(manifest.scene_actions), Object.values(SCENE_ACTIONS));
  const widgets = byKey(manifest.widgets);
  assert.deepEqual(keys(widgets.get('next_event').settings), ['device', 'event']);
  assert.deepEqual(values(byKey(widgets.get('next_event').settings).get('event')), EVENTS);
  assert.deepEqual(keys(widgets.get('outlook').settings), ['device']);
  const triggers = byKey(manifest.scene_triggers);
  const fields = (key) => byKey(triggers.get(key).fields);
  const variables = (key) => keys(triggers.get(key).variables);
  assert.deepEqual(
    [...fields('forecast_changed').keys()],
    ['device', 'event_type', 'quality_class', 'change'],
  );
  assert.deepEqual(values(fields('forecast_changed').get('event_type')), ['sunset', 'sunrise']);
  assert.deepEqual(values(fields('forecast_changed').get('quality_class')), QUALITIES);
  assert.deepEqual(values(fields('forecast_changed').get('change')), ['new', 'up', 'down']);
  assert.deepEqual(variables('forecast_changed'), [
    'device_name',
    'event_type',
    'day',
    'date',
    'time',
    'quality',
    'quality_class',
    'quality_label',
    'change',
    'previous_class',
    'cloud_cover',
    'direction',
    'direction_label',
    'golden_hour_start',
    'golden_hour_end',
    'blue_hour_start',
    'blue_hour_end',
    'summary',
  ]);
  assert.deepEqual(
    [...fields('magic_hour_started').keys()],
    ['device', 'kind', 'event_type', 'quality_class'],
  );
  assert.deepEqual(values(fields('magic_hour_started').get('kind')), KINDS);
  assert.deepEqual(variables('magic_hour_started'), [
    'device_name',
    'kind',
    'kind_label',
    'starts_at',
    'ends_at',
    'event_type',
    'event_time',
    'quality',
    'quality_class',
    'quality_label',
    'cloud_cover',
    'summary',
  ]);
  const action = manifest.scene_actions[0];
  assert.deepEqual(keys(action.fields), ['device', 'event_type', 'day']);
  assert.deepEqual(values(byKey(action.fields).get('day')), DAYS);
  assert.deepEqual([...values(byKey(action.fields).get('event_type'))].sort(), [...TYPES].sort());
  assert.deepEqual(keys(action.outputs), [
    'device_name',
    'available',
    'date',
    'time',
    'quality',
    'quality_class',
    'quality_label',
    'cloud_cover',
    'direction',
    'golden_hour_start',
    'golden_hour_end',
    'blue_hour_start',
    'blue_hour_end',
    'summary',
  ]);
  const app = source('../src/app.js');
  assert.match(app, /onWidgetGet\(WIDGETS\.NEXT_EVENT/);
  assert.match(app, /onWidgetGet\(WIDGETS\.OUTLOOK/);
  assert.match(app, /onSceneAction\(SCENE_ACTIONS\.GET_FORECAST/);
  assert.match(app, /onAction\(ACTIONS\.CHECK_PLACES/);
});

test('mirrors the values of the code', () => {
  const config = byKey(manifest.config_schema);
  assert.deepEqual(values(config.get('language')), [AUTO_LANGUAGE, ...LANGUAGES]);
  for (const slot of [1, 2, 3]) assert.equal(config.get(`house_${slot}`).source, 'houses');
});

test('limits of the store: sizes, timeouts, catalog fields', () => {
  const size = statSync(new URL('../gladys-assistant-integration.json', import.meta.url)).size;
  assert.ok(size < 100 * 1024, `${size} bytes`);
  for (const action of [...manifest.scene_actions, ...manifest.actions]) {
    assert.ok(action.timeout_seconds >= 5 && action.timeout_seconds <= 120, action.key);
  }
  for (const widget of manifest.widgets) {
    for (const setting of widget.settings ?? []) {
      assert.ok(!['secret', 'oauth2', 'account_link'].includes(setting.type), setting.key);
    }
  }
  for (const trigger of manifest.scene_triggers) {
    assert.ok(trigger.fields.length <= 10 && trigger.variables.length <= 20, trigger.key);
  }
  assert.ok(manifest.keywords.length >= 1 && manifest.keywords.length <= 10);
  const normalized = manifest.keywords.map((keyword) => keyword.trim().toLowerCase());
  assert.equal(new Set(normalized).size, normalized.length, 'keywords are unique');
  for (const keyword of normalized) assert.ok(keyword.length >= 2 && keyword.length <= 30, keyword);
  const cover = readFileSync(new URL('../cover.jpg', import.meta.url));
  assert.ok(cover.length < 150 * 1024, `cover.jpg: ${cover.length} bytes`);
});
