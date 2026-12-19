import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  distanceKm,
  fetchIncidents,
  filterIncidents,
  parseDescription,
  parseFeed,
  summarize,
} from '../src/rfs.js';
import { normalizeConfig } from '../src/config.js';
import { FEED, feature } from './helpers.js';
const config = normalizeConfig({ radius_km: 150 });

test('distanceKm is about 117 km between Sydney and Newcastle', () => {
  const km = distanceKm(-33.8688, 151.2093, -32.9283, 151.7817);
  assert.ok(km > 110 && km < 125, `got ${km}`);
});

test('parseDescription reads the KEY: value lines', () => {
  const fields = parseDescription(feature('a', 'Advice', 1, 1).properties.description);
  assert.equal(fields.location, 'MAIN RD, TOWN 2330');
  assert.equal(fields['council area'], 'Singleton');
  assert.equal(fields['responsible agency'], 'Rural Fire Service');
});

test('parseFeed sorts incidents nearest first and skips the ones without a location', () => {
  const incidents = parseFeed(FEED, config);
  assert.deepEqual(
    incidents.map((i) => i.id),
    ['b', 'a'],
  );
  assert.equal(incidents[0].level, 3);
  assert.equal(incidents[0].alert_level, 'emergency_warning');
  assert.equal(incidents[0].fire, true);
  assert.equal(incidents[1].type, 'Bush Fire');
});

test('parseFeed finds the first vertex of a feature that only has a polygon', () => {
  const polygonOnly = {
    features: [
      {
        geometry: { type: 'Polygon', coordinates: [[[151.0, -33.8]]] },
        properties: { guid: 'p', category: 'Not Applicable' },
      },
    ],
  };
  const [incident] = parseFeed(polygonOnly, config);
  assert.equal(incident.latitude, -33.8);
  assert.equal(incident.level, 0);
});

test('filterIncidents applies the radius and the minimum alert level', () => {
  const incidents = parseFeed(FEED, config);
  assert.equal(filterIncidents(incidents, { ...config, radius_km: 50 }).length, 1);
  assert.equal(
    filterIncidents(incidents, { ...config, min_alert_level: 'watch_and_act' }).length,
    1,
  );
  assert.equal(
    filterIncidents(incidents, { ...config, min_alert_level: 'emergency_warning' })[0].id,
    'b',
  );
  assert.equal(filterIncidents(incidents, config).length, 2);
});

test('fetchIncidents downloads, parses and filters without touching the network', async () => {
  const fetchFn = async () => ({ ok: true, json: async () => FEED });
  const incidents = await fetchIncidents(config, fetchFn);
  assert.equal(incidents.length, 2);
});

test('fetchIncidents reports an HTTP error', async () => {
  const fetchFn = async () => ({ ok: false, status: 503 });
  await assert.rejects(fetchIncidents(config, fetchFn), /HTTP 503/);
});

test('summarize counts, ranks and measures', () => {
  assert.deepEqual(summarize([]), { count: 0, highestLevel: 0, nearestKm: null });
  const summary = summarize(parseFeed(FEED, config));
  assert.equal(summary.count, 2);
  assert.equal(summary.highestLevel, 3);
  assert.ok(summary.nearestKm < 30);
});
