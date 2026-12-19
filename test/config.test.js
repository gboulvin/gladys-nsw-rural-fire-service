import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and coerces numeric strings', () => {
  const config = normalizeConfig({ latitude: '-32.9', longitude: '151.7', radius_km: '20' });
  assert.equal(config.latitude, -32.9);
  assert.equal(config.longitude, 151.7);
  assert.equal(config.radius_km, 20);
});

test('normalizeConfig falls back to the defaults for garbage values', () => {
  const config = normalizeConfig({
    radius_km: 'far',
    min_alert_level: 'nope',
    poll_frequency: 'x',
  });
  assert.equal(config.radius_km, DEFAULT_CONFIG.radius_km);
  assert.equal(config.min_alert_level, 'all');
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
});

test('normalizeConfig accepts a known minimum alert level', () => {
  assert.equal(normalizeConfig({ min_alert_level: 'advice' }).min_alert_level, 'advice');
});
