// -----------------------------------------------------------------------------
// Entry point of the Sunsethue external integration.
//
// Brings the sunrise and sunset quality forecasts of Sunsethue
// (sunsethue.com, a ray-based model on the ICON weather model) into Gladys,
// for up to three places, with the personal API key of the user:
//   - devices: one per place (quality of the next sunset and sunrise, the
//     forecast as sentences);
//   - scene triggers: forecast changed, golden or blue hour started;
//   - scene action: get the forecast of a sunrise or sunset;
//   - dashboard widgets: the next event, the three-day outlook.
//
// This file only wires the SDK client: the handlers are in src/app.js.
//
// Environment variables provided by the Gladys supervisor:
//   GLADYS_HOST_API_URL / GLADYS_INTEGRATION_TOKEN / GLADYS_INTEGRATION_SELECTOR
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { readFileSync } from 'node:fs';
import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { createApp } from './src/app.js';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

const gladys = new GladysIntegration();
createApp(gladys);

// --- Startup -----------------------------------------------------------------------
logger.info(`Starting the Sunsethue integration ${version}...`);
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
