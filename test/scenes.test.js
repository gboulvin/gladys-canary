import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { CanaryClient } from '../src/canary.js';
import { locationExternalId } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { createSync } from '../src/sync.js';
import { createFakeCanary } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

async function setup() {
  const canary = createFakeCanary();
  const gladys = createFakeGladys();
  const client = new CanaryClient({ username: 'u', password: 'p', fetchImpl: canary.fetch });
  const sync = createSync({ gladys, client });
  await sync.refresh();
  return { canary, gladys, runtime: { client, sync } };
}

test('set_mode changes the mode of the chosen location', async () => {
  const { canary, gladys, runtime } = await setup();
  const device = locationExternalId(gladys, '7');
  const outputs = await SCENE_ACTIONS.set_mode(gladys, {
    fields: { device, mode: 'night' },
    runtime,
  });
  assert.deepEqual(outputs, { mode: 'night' });
  const patch = canary.calls.find((c) => c.method === 'PATCH');
  assert.equal(JSON.parse(patch.options.body).mode, '/v1/modes/night/');
});

test('set_mode refuses a camera, an unknown mode and a missing account', async () => {
  const { gladys, runtime } = await setup();
  const camera = gladys.externalIds('camera', 'aaaabbbb').device;
  await assert.rejects(
    SCENE_ACTIONS.set_mode(gladys, { fields: { device: camera, mode: 'home' }, runtime }),
    /location/,
  );
  const device = locationExternalId(gladys, '7');
  await assert.rejects(
    SCENE_ACTIONS.set_mode(gladys, { fields: { device, mode: 'x' }, runtime }),
    /Unknown/,
  );
  await assert.rejects(
    SCENE_ACTIONS.set_mode(gladys, { fields: { device, mode: 'home' }, runtime: null }),
    /not configured/,
  );
});

test('refresh_now returns the number of devices', async () => {
  const { gladys, runtime } = await setup();
  assert.deepEqual(await SCENE_ACTIONS.refresh_now(gladys, { runtime }), { devices: 1 });
});

test('outputs the handlers return are declared in the manifest', async () => {
  const { gladys, runtime } = await setup();
  const outputs = await SCENE_ACTIONS.refresh_now(gladys, { runtime });
  const declared = manifest.scene_actions
    .find((a) => a.key === 'refresh_now')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs), declared);
});

test('the fired events only carry declared keys', async () => {
  const { canary, gladys, runtime } = await setup();
  canary.location.current_mode = { name: 'away' };
  canary.location.devices[0].online = false;
  await runtime.sync.refresh();
  assert.ok(gladys.fake.sceneEvents.length >= 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const name of Object.keys(data)) {
      assert.ok(declared.includes(name), `${key}.${name} is not declared`);
    }
  }
});
