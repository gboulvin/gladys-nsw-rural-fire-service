// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. The scene TRIGGERS are fired
// by the poll (src/devices/incidents.js). An action never fires a trigger.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { readFeed } from './devices/incidents.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the feed now and return what is around home, for the next actions.
  async refresh_incidents(gladys, { config, fetchFn }) {
    logger.info('Scene action refresh_incidents');
    const { summary } = await readFeed(gladys, config, fetchFn);
    return {
      incident_count: summary.count,
      highest_alert_level: summary.highestLevel,
      // -1: nothing nearby, so a scene can still compare the number.
      nearest_km: summary.nearestKm ?? -1,
    };
  },
};
