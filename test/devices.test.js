import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, FEATURE } from '../src/devices/index.js';

const gladys = createFakeGladys();
const snapshot = {
  locations: [
    {
      id: '7',
      name: 'Home',
      devices: [
        { id: '11', uuid: 'aaaabbbb', name: 'Living room' },
        { id: '12', uuid: 'ccccdddd', name: 'Porch' },
      ],
    },
  ],
  readings: {
    aaaabbbb: { temperature: 21, humidity: 40, air_quality: 0.5, battery: 80 },
    ccccdddd: {},
  },
};

test('one location device and one camera device per Canary device', () => {
  const devices = buildDiscoveredDevices(gladys, snapshot);
  assert.equal(devices.length, 3);
  assert.deepEqual(
    devices.map((d) => d.name),
    ['Home', 'Living room', 'Porch'],
  );
});

test('sensors follow what the device reports', () => {
  const [, living, porch] = buildDiscoveredDevices(gladys, snapshot);
  assert.equal(living.features.length, 6);
  assert.equal(porch.features.length, 2, 'image and motion only');
});

test('Gladys accepts the discovery payload', async () => {
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(buildDiscoveredDevices(fresh, snapshot));
  assert.equal(fresh.fake.discoveredDevices.length, 3);
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(gladys, snapshot)) {
    for (const f of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(f[column], undefined, `${f.external_id}: ${column} is missing`);
      }
      assert.ok(f.min <= f.max, `${f.external_id}: min exceeds max`);
    }
  }
});

test('external ids come from the Canary uuid, not from the name', () => {
  const [, living] = buildDiscoveredDevices(gladys, snapshot);
  assert.equal(living.external_id, gladys.externalIds('camera', 'aaaabbbb').device);
  assert.ok(
    living.features.some(
      (f) => f.external_id === gladys.externalIds('camera', 'aaaabbbb').feature(FEATURE.MOTION),
    ),
  );
});
