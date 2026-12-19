// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the
// received object so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Alert levels of the NSW RFS feed, from the lowest to the highest. The index is
// the value published in the "highest alert level" feature.
export const ALERT_LEVELS = ['not_applicable', 'advice', 'watch_and_act', 'emergency_warning'];

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  latitude: -33.8688, // Sydney
  longitude: 151.2093,
  radius_km: 50,
  // Lowest alert level kept: 'all' keeps every incident, the others keep that
  // level and above (values of ALERT_LEVELS, 'all' being the same as the first).
  min_alert_level: 'all',
  // Seconds between two reads of the feed. Gladys polls at most once a minute:
  // slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

function numberOr(value, fallback) {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const level = raw.min_alert_level;
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    // Force the types: config may arrive as strings from a form.
    latitude: numberOr(raw.latitude, DEFAULT_CONFIG.latitude),
    longitude: numberOr(raw.longitude, DEFAULT_CONFIG.longitude),
    radius_km: Math.max(1, numberOr(raw.radius_km, DEFAULT_CONFIG.radius_km)),
    min_alert_level:
      level === 'all' || ALERT_LEVELS.includes(level) ? level : DEFAULT_CONFIG.min_alert_level,
    poll_frequency: numberOr(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
