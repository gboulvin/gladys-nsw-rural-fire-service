// -----------------------------------------------------------------------------
// Client of the public NSW Rural Fire Service "major incidents" GeoJSON feed
// (no account, no API key), and the pure functions that turn it into incidents.
// -----------------------------------------------------------------------------

import { ALERT_LEVELS } from './config.js';

export const FEED_URL = 'https://www.rfs.nsw.gov.au/feeds/majorIncidents.json';

const EARTH_RADIUS_KM = 6371;

// The feed `category` property, mapped to an index of ALERT_LEVELS.
const CATEGORY_LEVEL = {
  'not applicable': 0,
  advice: 1,
  'watch and act': 2,
  'emergency warning': 3,
};

/** Great-circle distance between two points, in kilometres. */
export function distanceKm(lat1, lon1, lat2, lon2) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

// First point of a (possibly nested) GeoJSON geometry; the feed puts the
// incident location as a Point first, followed by its fire ground polygon.
function firstPoint(geometry) {
  if (!geometry) return null;
  if (geometry.type === 'Point') {
    const [lon, lat] = geometry.coordinates ?? [];
    return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
  }
  if (geometry.type === 'GeometryCollection') {
    for (const child of geometry.geometries ?? []) {
      const point = firstPoint(child);
      if (point) return point;
    }
  }
  // Polygon or multi-polygon without a Point: descend to the first vertex.
  let position = geometry.coordinates;
  while (Array.isArray(position) && Array.isArray(position[0])) {
    position = position[0];
  }
  const [lon, lat] = Array.isArray(position) ? position : [];
  if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  return null;
}

/** Parse the "KEY: value <br />" description of an incident. */
export function parseDescription(description = '') {
  const fields = {};
  for (const part of String(description).split(/<br\s*\/?>/i)) {
    const match = part.match(/^\s*([A-Z ]+?)\s*:\s*(.*?)\s*$/);
    if (match) fields[match[1].toLowerCase()] = match[2];
  }
  return fields;
}

function alertLevelOf(properties, fields) {
  const label = String(properties.category ?? fields['alert level'] ?? '').toLowerCase();
  return CATEGORY_LEVEL[label] ?? 0;
}

/**
 * Turn the GeoJSON feed into incidents sorted from the nearest to the farthest
 * of the configured home. Features without a usable location are ignored.
 */
export function parseFeed(feed, config) {
  const incidents = [];
  for (const feature of feed?.features ?? []) {
    const properties = feature.properties ?? {};
    const point = firstPoint(feature.geometry);
    if (!point || !properties.guid) continue;
    const fields = parseDescription(properties.description);
    const level = alertLevelOf(properties, fields);
    incidents.push({
      id: String(properties.guid),
      title: String(properties.title ?? ''),
      level,
      alert_level: ALERT_LEVELS[level],
      distance_km:
        Math.round(distanceKm(config.latitude, config.longitude, point.lat, point.lon) * 10) / 10,
      latitude: point.lat,
      longitude: point.lon,
      location: fields.location ?? '',
      council_area: fields['council area'] ?? '',
      status: fields.status ?? '',
      type: fields.type ?? '',
      size: fields.size ?? '',
      agency: fields['responsible agency'] ?? '',
      fire: fields.fire === 'Yes',
      updated: fields.updated ?? '',
      link: String(properties.link ?? ''),
    });
  }
  return incidents.sort((a, b) => a.distance_km - b.distance_km);
}

/** Keep the incidents inside the radius and at or above the minimum level. */
export function filterIncidents(incidents, config) {
  const minLevel =
    config.min_alert_level === 'all' ? 0 : ALERT_LEVELS.indexOf(config.min_alert_level);
  return incidents.filter(
    (incident) => incident.distance_km <= config.radius_km && incident.level >= minLevel,
  );
}

/** Download the feed and return the incidents around home (nearest first). */
export async function fetchIncidents(config, fetchFn = fetch) {
  const response = await fetchFn(FEED_URL, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`NSW RFS feed answered HTTP ${response.status}`);
  }
  return filterIncidents(parseFeed(await response.json(), config), config);
}

/** Summary published as device states. */
export function summarize(incidents) {
  return {
    count: incidents.length,
    highestLevel: incidents.reduce((max, incident) => Math.max(max, incident.level), 0),
    nearestKm: incidents.length > 0 ? incidents[0].distance_km : null,
  };
}
