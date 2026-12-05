import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CanaryClient } from '../src/canary.js';
import { createFakeCanary } from './helpers.js';

const clientOf = (canary) =>
  new CanaryClient({ username: 'me@example.com', password: 'pw', fetchImpl: canary.fetch });

test('login sends the password grant and later calls carry the bearer token', async () => {
  const canary = createFakeCanary();
  const locations = await clientOf(canary).getLocations();
  const login = canary.calls[0];
  assert.match(login.url, /access_token/);
  assert.equal(login.options.body.get('grant_type'), 'password');
  assert.equal(login.options.body.get('username'), 'me@example.com');
  assert.equal(canary.calls.at(-1).options.headers.Authorization, 'Bearer token-1');
  assert.equal(locations[0].devices[0].uuid, 'aaaabbbb', 'hyphens are removed from the uuid');
  assert.equal(locations[0].currentMode, 'armed');
  assert.equal(locations[0].isCelsius, true);
});

test('a refused login throws without leaking the password', async () => {
  const canary = createFakeCanary({ loginStatus: 401 });
  await assert.rejects(clientOf(canary).getLocations(), (err) => {
    assert.match(err.message, /refused/);
    assert.ok(!err.message.includes('pw'));
    return true;
  });
});

test('an expired token (401) is renewed once', async () => {
  const canary = createFakeCanary();
  const client = clientOf(canary);
  await client.getLocations();
  const inner = canary.fetch;
  let first = true;
  canary.fetch = async (url, options) => {
    if (first && String(url).includes('/v1/locations/')) {
      first = false;
      return { ok: false, status: 401 };
    }
    return inner(url, options);
  };
  client.fetch = canary.fetch;
  assert.equal((await client.getLocations()).length, 1);
  assert.equal(canary.calls.filter((c) => c.url.includes('access_token')).length, 2);
});

test('getReadings keeps the first (latest) value of each sensor type', async () => {
  const readings = await clientOf(createFakeCanary()).getReadings('11');
  assert.deepEqual(readings, { temperature: 21.5, humidity: 40, air_quality: 0.8 });
});

test('setLocationMode patches the location with the mode resource', async () => {
  const canary = createFakeCanary();
  await clientOf(canary).setLocationMode('7', 'away');
  const patch = canary.calls.find((c) => c.method === 'PATCH');
  assert.match(patch.url, /locations\/7\//);
  assert.deepEqual(JSON.parse(patch.options.body), { mode: '/v1/modes/away/', is_private: false });
  await assert.rejects(clientOf(canary).setLocationMode('7', 'party'), /Unknown Canary mode/);
});

test('getEntries sends the XSRF cookies of the web session', async () => {
  const canary = createFakeCanary({
    entries: [
      {
        id: 5,
        start_time: 't',
        device_uuids: ['aaaa-bbbb'],
        thumbnails: [{ signed_url: 'https://thumb/1' }],
      },
    ],
  });
  const [entry] = await clientOf(canary).getEntries('7');
  assert.deepEqual(entry, {
    id: '5',
    startTime: 't',
    deviceUuids: ['aaaabbbb'],
    thumbnail: 'https://thumb/1',
  });
  const call = canary.calls.find((c) => c.url.includes('/api/entries/'));
  assert.equal(call.options.headers['X-XSRF-TOKEN'], 'x1');
  assert.match(call.options.headers.Cookie, /ssesyranac=s1/);
});

test('getImage returns the SDK image format', async () => {
  const image = await clientOf(createFakeCanary()).getImage('https://thumb/1');
  assert.equal(image, `image/jpg;base64,${Buffer.from('jpeg-bytes').toString('base64')}`);
});
