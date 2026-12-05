import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { CanaryClient } from '../src/canary.js';
import { locationExternalId } from '../src/devices/index.js';
import { createSync } from '../src/sync.js';
import { CANARY_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';
import { createFakeCanary } from './helpers.js';

const widget = WIDGETS[CANARY_STATUS_WIDGET];

async function setup() {
  const canary = createFakeCanary();
  const gladys = createFakeGladys();
  const client = new CanaryClient({ username: 'u', password: 'p', fetchImpl: canary.fetch });
  const sync = createSync({ gladys, client });
  await sync.refresh();
  return { canary, gladys, runtime: { client, sync } };
}

test('the content is rendered exactly as sent', async () => {
  const { gladys, runtime } = await setup();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { runtime })), []);
});

test('without an account the widget asks to configure it', async () => {
  const content = await widget.get(createFakeGladys(), { runtime: null });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the live tile references a feature the integration publishes', async () => {
  const { gladys, runtime } = await setup();
  const { components } = await widget.get(gladys, { runtime });
  const tile = components.find((c) => c.device_feature);
  assert.equal(
    tile.device_feature,
    gladys.externalIds('camera', 'aaaabbbb').feature('temperature'),
  );
});

test('a mode button runs set_mode through the widget action', async () => {
  const { canary, gladys, runtime } = await setup();
  const { components } = await widget.get(gladys, { runtime });
  const away = components.find((c) => c.action?.params?.mode === 'away');
  assert.equal(away.action.params.device, locationExternalId(gladys, '7'));
  const toast = await widget.action(gladys, {
    actionKey: away.action.key,
    params: away.action.params,
    runtime,
  });
  assert.match(toast.en, /away/);
  assert.ok(canary.calls.some((c) => c.method === 'PATCH'));
});

test('an unknown widget action fails', async () => {
  const { gladys, runtime } = await setup();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, runtime }),
    /Unknown/,
  );
});
