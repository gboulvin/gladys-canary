import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { CanaryClient } from '../src/canary.js';
import { createSync, TRIGGERS } from '../src/sync.js';
import { createFakeCanary } from './helpers.js';

const entry = (id) => ({
  id,
  start_time: 't',
  device_uuids: ['aaaa-bbbb'],
  thumbnails: [{ signed_url: 'https://thumb/1' }],
});

function setup(state) {
  const canary = createFakeCanary(state);
  const gladys = createFakeGladys();
  const client = new CanaryClient({ username: 'u', password: 'p', fetchImpl: canary.fetch });
  return { canary, gladys, sync: createSync({ gladys, client }) };
}

const statesOf = (gladys, key) =>
  gladys.fake.states.filter((s) => s.device_feature_external_id?.endsWith(key));

test('refresh publishes the monitoring mode and the sensors', async () => {
  const { gladys, sync } = setup();
  await sync.refresh();
  const published = gladys.fake.states.map((s) => s.device_feature_external_id);
  assert.ok(published.some((id) => id.endsWith(':mode')));
  assert.equal(statesOf(gladys, ':temperature')[0].state, 21.5);
  assert.equal(statesOf(gladys, ':humidity')[0].state, 40);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first pass fires nothing');
});

test('a new entry is a motion: state, image and one motion_detected event', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { canary, gladys, sync } = setup({ entries: [entry(1)] });
  await sync.refresh();
  await sync.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'same entry, no event');

  canary.entries = [entry(2), entry(1)];
  await sync.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, TRIGGERS.MOTION_DETECTED);
  assert.equal(gladys.fake.sceneEvents[0].data.device_name, 'Living room');
  assert.equal(statesOf(gladys, ':motion').at(-1).state, 1);
  assert.equal(gladys.fake.cameraImages.length, 1);

  await sync.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 1, 'no second event for the same entry');
  t.mock.timers.tick(30_000);
  assert.equal(statesOf(gladys, ':motion').at(-1).state, 0, 'motion clears by itself');
  sync.stop();
});

test('a mode change fires mode_changed, an offline device device_offline', async () => {
  const { canary, gladys, sync } = setup();
  await sync.refresh();
  canary.location.current_mode = { name: 'away' };
  canary.location.devices[0].online = false;
  await sync.refresh();
  const keys = gladys.fake.sceneEvents.map((e) => e.key).sort();
  assert.deepEqual(keys, [TRIGGERS.DEVICE_OFFLINE, TRIGGERS.MODE_CHANGED]);
  const mode = gladys.fake.sceneEvents.find((e) => e.key === TRIGGERS.MODE_CHANGED);
  assert.equal(mode.data.mode, 'away');
  await sync.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 2, 'events fire on the transition only');
});

test('getImage serves the latest thumbnail, and fails without one', async () => {
  const { sync } = setup({ entries: [entry(1)] });
  await assert.rejects(sync.getImage('aaaabbbb'), /No image/);
  await sync.refresh();
  assert.match(await sync.getImage('aaaabbbb'), /^image\/jpg;base64,/);
});

test('a failing entries call does not block the readings', async () => {
  const { canary, gladys } = setup();
  const inner = canary.fetch;
  canary.fetch = async (url, options) =>
    String(url).includes('/api/entries/') ? { ok: false, status: 500 } : inner(url, options);
  const client = new CanaryClient({ username: 'u', password: 'p', fetchImpl: canary.fetch });
  const failing = createSync({ gladys, client });
  await failing.refresh();
  assert.equal(statesOf(gladys, ':temperature').length, 1);
});
