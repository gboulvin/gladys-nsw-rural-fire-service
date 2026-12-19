// -----------------------------------------------------------------------------
// Device type: INCIDENTS AROUND HOME
// One device summarizes the NSW RFS incidents inside the configured radius:
// how many, the highest alert level, the distance of the nearest one. It is
// refreshed by polling, and fires scene triggers when an incident appears or
// its alert level goes up.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { ALERT_LEVELS } from '../config.js';
import { fetchIncidents, summarize } from '../rfs.js';

const DEVICE_TYPE = 'incidents';
const logger = createLogger({ name: DEVICE_TYPE });

// The id the platform gives the device: the feed is the one NSW-wide feed.
const PLATFORM_DEVICE_ID = 'nsw-rfs-major-incidents';

export const FEATURE = {
  COUNT: 'count',
  HIGHEST_LEVEL: 'highest_level',
  NEAREST_KM: 'nearest_km',
};

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const NEW_INCIDENT_TRIGGER = 'new_incident';
export const ALERT_RAISED_TRIGGER = 'alert_level_raised';

// A scene event per incident is capped: the core admits 300 events a minute.
const MAX_EVENTS_PER_POLL = 20;

// Last read of the feed, shared with the scene action and the widget.
let latest = null;
// Alert level of each incident seen by the previous poll (null: no baseline
// yet, the first poll fires nothing, or a restart would announce every fire).
let known = null;

/** Forget the baseline: the next poll only records it, without events. */
export function resetBaseline() {
  known = null;
}

/** Last incidents read, or null before the first read. */
export function lastRead() {
  return latest;
}

/**
 * Read the feed, publish the device states and remember the result. Fires no
 * scene event: those belong to the poll alone (an action must never fire a
 * trigger, and a manual read must not hide a new incident from the poll).
 */
export async function readFeed(gladys, config, fetchFn) {
  const incidents = await fetchIncidents(config, fetchFn);
  const summary = summarize(incidents);
  latest = { incidents, summary };
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const states = [
    { device_feature_external_id: ids.feature(FEATURE.COUNT), state: summary.count },
    { device_feature_external_id: ids.feature(FEATURE.HIGHEST_LEVEL), state: summary.highestLevel },
  ];
  // No incident, no distance: the last value would claim a fire that is over.
  if (summary.nearestKm !== null) {
    states.push({
      device_feature_external_id: ids.feature(FEATURE.NEAREST_KM),
      state: summary.nearestKm,
    });
  }
  await gladys.publishStates(states);
  return latest;
}

// Flat event data: only keys declared in the trigger `fields` / `variables`
// are kept by the core.
function eventData(incident) {
  return {
    title: incident.title,
    alert_level: incident.alert_level,
    distance_km: incident.distance_km,
    location: incident.location,
    type: incident.type,
    status: incident.status,
    size: incident.size,
  };
}

async function fireEvents(gladys, incidents) {
  const previous = known;
  known = new Map(incidents.map((incident) => [incident.id, incident.level]));
  if (!previous) return 0;
  let fired = 0;
  for (const incident of incidents) {
    if (fired >= MAX_EVENTS_PER_POLL) break;
    const before = previous.get(incident.id);
    if (before === undefined) {
      await gladys.publishSceneEvent(NEW_INCIDENT_TRIGGER, eventData(incident));
      fired += 1;
    } else if (incident.level > before) {
      await gladys.publishSceneEvent(ALERT_RAISED_TRIGGER, {
        ...eventData(incident),
        previous_alert_level: ALERT_LEVELS[before],
      });
      fired += 1;
    }
  }
  return fired;
}

export const incidentsDevice = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by the tests).
  sceneTriggers: [NEW_INCIDENT_TRIGGER, ALERT_RAISED_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'NSW RFS incidents',
      external_id: ids.device,
      // The user's own refresh interval is applied by the poll dispatcher.
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Incidents nearby',
          external_id: ids.feature(FEATURE.COUNT),
          category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
          min: 0,
          max: 1000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Highest alert level (0 none, 1 advice, 2 watch and act, 3 emergency)',
          external_id: ids.feature(FEATURE.HIGHEST_LEVEL),
          category: DEVICE_FEATURE_CATEGORIES.LEVEL_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
          min: 0,
          max: ALERT_LEVELS.length - 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Nearest incident',
          external_id: ids.feature(FEATURE.NEAREST_KM),
          category: DEVICE_FEATURE_CATEGORIES.DISTANCE_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.KM,
          min: 0,
          max: 2000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  // Manifest action: the "Test the feed" button of the Configuration screen.
  actions: {
    async test_feed(gladys, { config, fetchFn }) {
      logger.info('Action test_feed -> live request to the feed');
      const { summary } = await readFeed(gladys, config, fetchFn);
      return {
        en: `NSW RFS feed OK: ${summary.count} incident(s) within ${config.radius_km} km.`,
        fr: `Flux NSW RFS OK : ${summary.count} incident(s) dans un rayon de ${config.radius_km} km.`,
        de: `NSW-RFS-Feed OK: ${summary.count} Einsatz/Einsätze im Umkreis von ${config.radius_km} km.`,
        es: `Feed de NSW RFS correcto: ${summary.count} incidente(s) en ${config.radius_km} km.`,
      };
    },
  },

  async onPoll(gladys, config, fetchFn) {
    logger.info('Polling the NSW RFS feed...');
    const { incidents } = await readFeed(gladys, config, fetchFn);
    const fired = await fireEvents(gladys, incidents);
    logger.info(`Read ${incidents.length} incident(s) around home, ${fired} event(s) fired`);
  },
};
