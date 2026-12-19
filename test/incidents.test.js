import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  ALERT_RAISED_TRIGGER,
  NEW_INCIDENT_TRIGGER,
  incidentsDevice,
  resetBaseline,
} from '../src/devices/incidents.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { INCIDENTS_WIDGET, WIDGETS } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { FEED, feature } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ radius_km: 150 });
const feedOf = (...features) => ({ features });
const fetchOf = (body) => async () => ({ ok: true, json: async () => body });
const declaration = (list, key) => manifest[list].find((entry) => entry.key === key);

test('Gladys accepts the discovery payload and every feature has its required columns', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
  for (const device of devices) {
    for (const f of device.features) {
      assert.ok(f.name);
      assert.ok(Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
      assert.equal(typeof f.read_only, 'boolean');
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
});

test('findBlueprintByDevice routes an external_id to its owner', () => {
  const gladys = createFakeGladys();
  const device = { external_id: incidentsDevice.deviceExternalId(gladys) };
  assert.equal(findBlueprintByDevice(gladys, device), incidentsDevice);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('a poll publishes the count, the highest level and the nearest distance', async () => {
  resetBaseline();
  const gladys = createFakeGladys();
  await incidentsDevice.onPoll(gladys, config, fetchOf(FEED));
  const byId = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id.split(':').pop(), s.state]),
  );
  assert.equal(byId.count, 2);
  assert.equal(byId.highest_level, 3);
  assert.ok(byId.nearest_km < 30);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first poll only records a baseline');
});

test('a quiet feed publishes 0 and no distance', async () => {
  resetBaseline();
  const gladys = createFakeGladys();
  await incidentsDevice.onPoll(gladys, config, fetchOf(feedOf()));
  assert.equal(gladys.fake.states.length, 2);
});

test('new incidents and raised alert levels fire their triggers, once', async () => {
  resetBaseline();
  const gladys = createFakeGladys();
  const first = feedOf(feature('a', 'Advice', 151.2, -32.9));
  await incidentsDevice.onPoll(gladys, config, fetchOf(first));

  const second = feedOf(
    feature('a', 'Watch and Act', 151.2, -32.9),
    feature('b', 'Advice', 151.0, -33.82),
  );
  await incidentsDevice.onPoll(gladys, config, fetchOf(second));
  const keys = gladys.fake.sceneEvents.map((e) => e.key).sort();
  assert.deepEqual(keys, [ALERT_RAISED_TRIGGER, NEW_INCIDENT_TRIGGER].sort());

  await incidentsDevice.onPoll(gladys, config, fetchOf(second));
  assert.equal(gladys.fake.sceneEvents.length, 2, 'nothing changed, nothing fired');

  // A lower level is not an escalation.
  await incidentsDevice.onPoll(gladys, config, fetchOf(first));
  assert.equal(gladys.fake.sceneEvents.length, 2);
});

test('event data only carries primitive keys the triggers declare', async () => {
  resetBaseline();
  const gladys = createFakeGladys();
  await incidentsDevice.onPoll(
    gladys,
    config,
    fetchOf(feedOf(feature('a', 'Advice', 151.2, -32.9))),
  );
  await incidentsDevice.onPoll(
    gladys,
    config,
    fetchOf(
      feedOf(feature('a', 'Emergency Warning', 151.2, -32.9), feature('b', 'Advice', 151.0, -33.8)),
    ),
  );
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = declaration('scene_triggers', key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const [k, v] of Object.entries(data)) {
      assert.ok(declared.includes(k), `${key}: data.${k} is not declared`);
      assert.ok(v === null || typeof v !== 'object');
    }
    const options = trigger.fields.find((f) => f.key === 'alert_level').options.map((o) => o.value);
    assert.ok(options.includes(data.alert_level));
  }
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  resetBaseline();
  const gladys = createFakeGladys();
  const device = { external_id: incidentsDevice.deviceExternalId(gladys) };
  let reads = 0;
  const original = incidentsDevice.onPoll;
  incidentsDevice.onPoll = async () => {
    reads += 1;
  };
  try {
    const poll = createPoller();
    assert.equal(await poll(gladys, device, config), true);
    t.mock.timers.tick(60_000);
    assert.equal(await poll(gladys, device, config), false);
    t.mock.timers.tick(240_000);
    assert.equal(await poll(gladys, device, config), true);
    assert.equal(reads, 2);
  } finally {
    incidentsDevice.onPoll = original;
  }
});

test('the test_feed action and the refresh_incidents scene action read the feed', async () => {
  const gladys = createFakeGladys();
  const message = await incidentsDevice.actions.test_feed(gladys, {
    config,
    fetchFn: fetchOf(FEED),
  });
  assert.match(message.en, /2 incident/);
  for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang]);

  const outputs = await SCENE_ACTIONS.refresh_incidents(gladys, { config, fetchFn: fetchOf(FEED) });
  assert.equal(outputs.incident_count, 2);
  assert.equal(outputs.highest_alert_level, 3);
  const declared = declaration('scene_actions', 'refresh_incidents').outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), declared.sort());
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires a trigger');

  const none = await SCENE_ACTIONS.refresh_incidents(gladys, {
    config,
    fetchFn: fetchOf(feedOf()),
  });
  assert.equal(none.nearest_km, -1);
});

test('the incidents widget content is valid, with and without incidents', async () => {
  const widget = WIDGETS[INCIDENTS_WIDGET];
  for (const body of [FEED, feedOf()]) {
    for (const language of ['en', 'fr', 'de', 'es']) {
      const gladys = createFakeGladys();
      await SCENE_ACTIONS.refresh_incidents(gladys, { config, fetchFn: fetchOf(body) });
      const content = await widget.get(gladys, { config, language, settings: {} });
      assert.deepEqual(validateWidgetContent(content), []);
    }
  }
});

test('the widget refresh button reads the feed, an unknown action throws', async () => {
  const widget = WIDGETS[INCIDENTS_WIDGET];
  const gladys = createFakeGladys();
  const toast = await widget.action(gladys, {
    actionKey: 'refresh',
    config,
    fetchFn: fetchOf(FEED),
  });
  assert.match(toast.en, /2 incident/);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', config }),
    /Unknown widget action/,
  );
});
