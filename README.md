# Gladys Sunsethue

**English** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md)

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/William-De71/gladys-sunsethue?sort=semver)](https://github.com/William-De71/gladys-sunsethue/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/William-De71/gladys-sunsethue/release.yml?branch=main&label=CI)](https://github.com/William-De71/gladys-sunsethue/actions/workflows/release.yml)
[![Gladys](https://img.shields.io/badge/Gladys-%E2%89%A5%205.3.0-2f6fb5)](https://gladysassistant.com)

![Sunsethue for Gladys Assistant](cover.jpg)

An external integration for [Gladys Assistant](https://gladysassistant.com) that brings the forecasts of [Sunsethue](https://sunsethue.com) into Gladys: how beautiful the next sunrises and sunsets of your places will be, with their golden and blue hours. A free personal API key is enough.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Features

- A **device per place** (a house of Gladys or coordinates, up to three): quality of the next sunset and of the next sunrise (%), the forecast as sentences.
- **2 scene triggers**: forecast changed (better, worse, next event; filters on sunrise or sunset and quality), golden or blue hour started.
- **1 scene action**: the forecast of a sunrise or sunset, today to the day after, without any credit.
- **2 dashboard widgets**: the next sunset (quality gauge, golden and blue hours, clouds, direction), the three-day outlook.
- Readings timed on the runs of the weather model, about 120 credits a day a place (1,000 in the free plan); English, French, German and Spanish everywhere.

Not affiliated with Sunsethue. Its terms allow personal, non-commercial use and ask to name Sunsethue wherever its data is shown: the widgets do.

![The Sunset forecast and Three-day outlook widgets (generated illustration, not a screenshot)](docs/assets/widgets.en.png)

## How it works

![Architecture (illustration)](docs/assets/architecture.svg)

```mermaid
flowchart LR
  G[Gladys<br/>devices, scenes, widgets] <-- "REST + WebSocket<br/>/api/integration/v1/*" --> I[gladys-sunsethue<br/>Docker container]
  I -- "HTTPS, x-api-key" --> S[Sunsethue API<br/>sunrise and sunset forecasts]
```

```mermaid
sequenceDiagram
  participant U as User
  participant G as Gladys
  participant I as Integration
  participant S as Sunsethue
  U->>G: paste the API key, choose a house, save
  G->>I: configuration
  I->>S: /forecast (6 events, 3 days)
  I->>G: discovered device "Sunsethue Home"
  U->>G: add the device (Discover tab)
  G->>I: device created
  I->>G: states (sunset and sunrise quality, forecast)
  Note over I: every minute: magic hours, from memory
  I->>G: scene event "Magic hour started"
  Note over I,S: after each run of the model (about 4 a day)
  I->>S: /forecast
  I->>G: scene event "Forecast changed"
```

Sunsethue computes the quality of each sunrise and sunset from the ICON model of the DWD (0.25° grid, 72 hours ahead, four runs a day). The integration asks `/forecast` for each place (30 credits), keeps it until the `next_expected_update` of the answer plus 15 minutes (1 to 12 hours), and reads the credits of the day on the free `/usage`. Widgets, scene actions and the magic hours never cost a request. A refused key waits for a new configuration, the daily quota for midnight UTC.

### Transport

Cloud only: the integration contacts `api.sunsethue.com` and nothing else, with your key in the `x-api-key` header. The coordinates of your places, rounded to about 1 km, are sent there. The catalog shows the "cloud" badge.

## Devices and features

| Feature              | Category / type               | Values                                                      |
| -------------------- | ----------------------------- | ----------------------------------------------------------- |
| Next sunset quality  | `level-sensor` / `decimal`, % | 0 to 100, tonight's until its blue hour ends, then the next |
| Next sunrise quality | `level-sensor` / `decimal`, % | the same, for the sunrise                                   |
| Forecast             | `text` / `text`               | both, as sentences                                          |

## Scene triggers, actions and widgets

| Kind    | Key                  | Use                                                                               |
| ------- | -------------------- | --------------------------------------------------------------------------------- |
| Trigger | `forecast_changed`   | The class of the next sunrise or sunset changed, or the next one has its forecast |
| Trigger | `magic_hour_started` | A golden or blue hour starts (filters: kind, sunrise or sunset, quality)          |
| Action  | `get_forecast`       | Sunrise or sunset, today to the day after: time, quality, magic hours, summary    |
| Widget  | `next_event`         | The next sunset (or sunrise): gauge, time, golden and blue hours, clouds          |
| Widget  | `outlook`            | The coming sunrises and sunsets with their quality                                |

Examples:

- Golden hour of a great or excellent sunset → send `{{triggerEvent.data.summary}}`: take the camera out.
- The sunset of tonight turns great → a notification.
- Blue hour of the evening → light the living room softly.

## Requirements

- Gladys Assistant **5.3.0** or later (house selector, catalog keywords, widgets and scenes of external integrations). Older instances cannot install it.
- A free Sunsethue account and its API key ([sunsethue.com/dev-api](https://sunsethue.com/dev-api)).
- A house located in Gladys, or coordinates; Internet access from Gladys.

## Installation

- **From the store**: Integrations → search "Sunsethue" → Install.
- **From the repository URL**: Integrations → Install an integration → `https://github.com/William-De71/gladys-sunsethue`.
- **Developer mode**: see the Gladys documentation on external integrations, and [Development](#development).

## Configuration

| Field               | Description                                                 |
| ------------------- | ----------------------------------------------------------- |
| API key             | The key of the Sunsethue API portal (required, secret)      |
| House (×3)          | A house of Gladys: its location is used                     |
| Or coordinates (×3) | "latitude, longitude", win over the house                   |
| Language            | Feature names, scene texts and status; automatic by default |

The action **Check the places** reads Sunsethue now (about 30 credits a place) and shows each forecast and the credits of the day.

## Usage

1. Paste the key, configure the places and save.
2. In the **Discover** tab, add the "Sunsethue …" devices.
3. Add the widgets to a dashboard and create scenes with the triggers and the action. The details are in the [documentation](docs/en.md).

## Development

```bash
npm install
npm test                       # node --test, never touches the network (documented answer format)
npm run lint && npm run format:check
npx github:GladysAssistant/integration-store . --skip-image-check
scripts/build-cover.sh         # cover.jpg from docs/assets/cover.svg
docs/illustrations/render.sh   # docs/assets/widgets.<lang>.png
node .github/scripts/release.mjs next
```

Locally, the SDK reads `GLADYS_HOST_API_URL`, `GLADYS_INTEGRATION_TOKEN` and `GLADYS_INTEGRATION_SELECTOR`, and `TZ` sets the timezone of the days; `DEBUG=gladys-integration-sdk` prints the SDK logs. The rules of the project are in [CLAUDE.md](CLAUDE.md).

## Release process

![Release pipeline (illustration)](docs/assets/release-pipeline.svg)

Every merge on `main` runs the CI, then computes the version from the [Conventional Commits](https://www.conventionalcommits.org/) since the last tag: `feat` → minor, `fix` / `perf` → patch, `!` or `BREAKING CHANGE` → major (a minor before 1.0.0); `docs`, `chore`, `ci`, `test`, `style`, `refactor`, `build` alone publish nothing. The changelog section is generated, the tag pushed, the multi-arch image built, then `main` receives the release commit, the GitHub Release is created and a last job checks the public image, the store validator and the topic.

- The pull request title becomes the squash commit, then the changelog line: write it in English, for the user. Never edit `CHANGELOG.md` by hand.
- 1.0.0 is a decision: Actions → Release → Run workflow with `release-as: 1.0.0`. `dry-run` shows the version and the notes without publishing anything.
- **Protected branch**: rulesets require a pull request on `main` and lock the `v*` tags; only the maintainer and deploy keys get through. The release pushes with the deploy key of the `release` environment (secret `RELEASE_DEPLOY_KEY`, `main` only): a run from another branch never gets it. `build.yml` and `github-release.yml` do not start on a tag: the release calls them, or run them by hand (Actions → Run workflow, with `version` for the image) to finish a release.

## Troubleshooting

See the [documentation](docs/en.md#troubleshooting): no key or a refused key, the credits of the day used up, a house without a position, no forecast beyond 70° N.

## Contributing

Issues and pull requests welcome. Run `npm run format:check && npm run lint && npm test` before opening a pull request, and never change a stored key (external ids, trigger and action keys: see [CLAUDE.md](CLAUDE.md)).

## Security

See [SECURITY.md](SECURITY.md): report vulnerabilities privately. The API key is a secret of the configuration, sent only to `api.sunsethue.com` in a header, never logged; the integration runs read-only, without root rights, in its container.

## Screenshots to come

Real screenshots of the device in Gladys (Discover tab, device page) will replace the generated illustrations once the integration runs on a real instance with a real key.

## License

[Apache-2.0](LICENSE). Forecasts: Sunsethue (Tropoflow), with each user's own key, for personal use: see [NOTICE](NOTICE). Not affiliated with Sunsethue.
