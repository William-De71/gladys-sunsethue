# CLAUDE.md

Project rules for coding assistants (Claude Code reads this file) and for human
contributors.

## What this is

A Gladys Assistant **external integration** for
[Sunsethue](https://sunsethue.com), the sunrise and sunset quality forecasts of
Tropoflow (Belgium): a Node.js service (Node 22+, ESM, no build step) that runs
in its own sandboxed Docker container and talks to Gladys through
[`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js),
its only runtime dependency.

Each user brings their own API key (free plan: 1,000 credits a day, personal and
non-commercial use). The terms of Sunsethue ask for a reference to Sunsethue
(name, link or logo) wherever its data is shown: every widget names it.

## Commands

```bash
npm install
npm test                                  # node --test, never touches the network
node --test test/app.test.js              # one file
npm run lint                              # ESLint
npm run format:check                      # Prettier, as the CI runs it
npm run format                            # Prettier, fix in place
npx github:GladysAssistant/integration-store . --skip-image-check   # store checks
scripts/build-cover.sh                    # cover.jpg from docs/assets/cover.svg
docs/illustrations/render.sh              # docs/assets/widgets.<lang>.png
node .github/scripts/release.mjs next     # the version the next release would get
```

## Architecture

```
index.js                SDK wiring only (new GladysIntegration + createApp)
src/app.js              every handler, places resolution, status messages
src/sunsethue-api.js    the client: /forecast, /usage, the parsers, error kinds
src/watcher.js          the reading clock: after each model run, 1 to 12 h, failures
src/tracker.js          what is new (class changed, next event, magic hour started)
src/forecast.js         the current event, its day, the magic hours (pure)
src/quality.js          the five classes of Sunsethue, percentages
src/text.js             the words of an event (when, quality) for all the texts
src/geo.js              coordinates, place ids, the 16-point compass
src/events.js           scene trigger payloads and scene action outputs
src/device.js           one device per place, its three features and states
src/widgets.js          the `next_event` and `outlook` widgets (pure, reused by gen.mjs)
src/config.js           configuration (API key, places, language)
src/i18n.js             runtime texts, en / fr / de / es
src/time.js, dates.js   timezone (TZ given by the supervisor) and YYYY-MM-DD helpers
gladys-assistant-integration.json   manifest
docs/{en,fr,de,es}.md   user documentation, re-hosted by the store
docs/illustrations/     generated widget images (render.sh, gen.mjs, render.js)
test/fixtures/          a forecast in the documented answer format (values made up)
.github/scripts/release.mjs         version, changelog, bump (tested in test/)
```

## What Sunsethue answers

Documented on documenter.getpostman.com/view/39964523/2sAYBUDY4W (read
2026-12-05). The key goes in the `x-api-key` header (the `key=` query parameter
also works: never use it, it would land in logs).

- `GET https://api.sunsethue.com/forecast?latitude=…&longitude=…` -> `{ time,
run, next_expected_update, location, grid_location, data: [event, …] }`, six
  events (3 days, sunrise and sunset) by default; an event is `{ type, model_data,
quality (0–1), quality_text, cloud_cover (0–1), time (UTC), direction (degrees),
magics: { golden_hour: [start, end], blue_hour: [start, end] } }`. `quality`,
  `quality_text` and `cloud_cover` only when `model_data` is true. Credits: 5 an
  event with model data, 1 without. `quality_text` is documented lower case and
  shown capitalized in the examples ("Poor"): compare lower-cased.
- `GET /usage` -> `{ daily_usage, daily_quota, plan, time }`, free.
- Errors: HTTP 400 `{ status, code, message }`. Seen live: code 201 "No API
  key", 202 "Invalid API key" (the key is checked before the parameters).
  Documented: 204 "Exceeded daily quota". 500 for a server error.
- Model: ICON (DWD), 0.25° grid, runs 00/06/12/18z out at about 05/11/17/23
  UTC, 72 h ahead, 55° S to 70° N; forecasts kept 7 days back. Sunsethue asks to
  cache until `next_expected_update`.
- Classes: poor ≤ 0.20 < fair ≤ 0.40 < good ≤ 0.60 < great ≤ 0.80 < excellent.

No real key was used to write the integration: the fixture follows the
documented format with made-up values. Check the first real answers.

## Rules

- **Keys are forever**: device and feature external ids
  (`ext:<selector>:place:house-<house selector>` or
  `place:point-n48857-e2352`, coordinates to about 100 m), feature `category` /
  `type` / `unit` / `min` / `max`, the quality classes (`poor` … `excellent`),
  `sunrise` / `sunset`, `golden_hour` / `blue_hour`, `new` / `up` / `down`,
  `today` / `tomorrow` / `day_after`, the compass keys (`n` … `nnw`), the keys
  of `config_schema`, `actions`, the widgets and their settings, scene triggers
  (fields, options, variables) and the scene action (fields, outputs).
  `test/manifest.test.js` lists them on purpose.
- **Spare the credits**: one forecast a place after each model run
  (`next_expected_update` + 15 min, between 1 and 12 hours), one request at a
  time, 1 second apart. Widgets, the scene action and the magic hours read the
  memory, never the API. A refused key waits for a new key (or 6 hours), the
  quota for 00:10 UTC, anything else 30 minutes. "Check the places" forces a
  reading (30 credits a place): the docs say so.
- **The API key never leaves the header**: never in a URL, a log line, a state,
  a scene payload or an error message. Coordinates are sent with 2 decimals.
- **A failed reading changes nothing**: the last forecast stays. The first
  reading of a place is a baseline: no scene event replays what is already
  known. A scene action never fires a scene trigger.
- **The current event** stays until its last magic hour is over: the device,
  the widget and `forecast_changed` (`new`) all use `currentEvent()`.
- **`should_poll` stays false**; every feature is read-only. Unknown values
  are not published.
- **The container rootfs is read-only.** Nothing is written, not even under
  `/data`.
- **Four languages.** Every user-facing text (manifest, `src/i18n.js`,
  `docs/*.md`, README) exists in English, French, German and Spanish
  (`test/i18n.test.js`).
- **Widget images.** After any change to the content of a widget, run
  `docs/illustrations/render.sh` again and look at the four PNG files (a tile
  is narrow: short values).
- **Versions belong to the Release workflow**: never edit `version` in
  `package.json`, the lockfile or the manifest, nor the `docker_image` tag.
  The version stays below 1.0.0 until the maintainer runs the Release workflow
  with `release-as: 1.0.0`.
- **Changelog.** Never edit CHANGELOG.md by hand, it is generated at the
  release. Write the PR title as the line the user will read.
- **Commits and PR titles** follow Conventional Commits, in English: `feat` ->
  minor, `fix` / `perf` -> patch, `!` or `BREAKING CHANGE:` -> major (minor
  below 1.0.0); `docs`, `chore`, `ci`, `test`, `style`, `refactor`, `build`
  release nothing.
- **Manifest.** Texts are objects `{ "en", "fr", "de", "es" }`; the catalog
  `description` holds 10 to 100 characters per language. `location: true`,
  Gladys `>=5.3.0`, no `countries`, transport `["cloud"]`.
- **Forum drafts** (`.github/forum-*.md`) are never committed.
- **Style.** Prettier formats, ESLint catches mistakes. Comments explain why,
  in English. Tests never touch the network.
