# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions
follow [Semantic Versioning](https://semver.org/). This file is generated at
each release from the Conventional Commits: do not edit it by hand.

## [0.1.0] - 2026-12-05

### Added

- Sunsethue sunrise and sunset quality forecasts for up to three places, a house of Gladys or coordinates, with your own free API key (about 120 credits a day a place, inside the 1,000 of the free plan).
- A device per place: quality of the next sunset and of the next sunrise (%), and the forecast as sentences.
- Scene triggers "Forecast changed" (filters: sunrise or sunset, quality, better, worse or next event) and "Magic hour started" (golden or blue hour, morning or evening).
- Scene action "Get the sunset forecast" (sunrise or sunset, today to the day after), read from memory without any credit.
- Dashboard widgets "Sunset forecast" (quality gauge, time, golden and blue hours, clouds, direction) and "Three-day outlook", naming Sunsethue as its terms ask.
- Readings timed on the runs of the weather model (about 4 a day), the quota and a refused key handled without retrying every minute; the credits of the day in the status.
- English, French, German and Spanish everywhere: settings, devices, widgets, scenes and documentation.

[0.1.0]: https://github.com/William-De71/gladys-sunsethue/releases/tag/v0.1.0
