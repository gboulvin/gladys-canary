// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`.
//
//   - set_mode: change the monitoring mode of a Canary location;
//   - refresh_now: read the Canary cloud right away.
//
// Triggers are the other direction: src/sync.js fires them. A scene action
// never fires an event itself (a scene bound to it would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MODES } from './canary.js';
import { locationExternalId } from './devices/index.js';
import { msg } from './i18n.js';

const logger = createLogger({ name: 'scenes' });

function requireRuntime(runtime) {
  if (!runtime) {
    throw new Error('Canary is not configured: fill in the account in the Configuration screen');
  }
  return runtime;
}

/**
 * Set the monitoring mode of the location behind a location device.
 * @returns the location that was changed
 */
export async function setMonitoringMode(gladys, runtime, externalId, mode) {
  const { client, sync } = requireRuntime(runtime);
  if (!MODES.includes(mode)) {
    throw new Error(`Unknown monitoring mode: ${mode}`);
  }
  const location = sync.snapshot.locations.find(
    (candidate) => locationExternalId(gladys, candidate.id) === externalId,
  );
  if (!location) {
    throw new Error('Choose a Canary location device (not a camera)');
  }
  await client.setLocationMode(location.id, mode);
  return location;
}

export function describeMode(location, mode) {
  return msg(
    `${location.name}: mode ${mode}.`,
    `${location.name} : mode ${mode}.`,
    `${location.name}: Modus ${mode}.`,
    `${location.name}: modo ${mode}.`,
  );
}

export const SCENE_ACTIONS = {
  async set_mode(gladys, { fields, runtime }) {
    logger.info(`Scene action set_mode <- ${fields.mode}`);
    await setMonitoringMode(gladys, runtime, fields.device, fields.mode);
    return { mode: fields.mode };
  },

  async refresh_now(gladys, { runtime }) {
    logger.info('Scene action refresh_now');
    const snapshot = await requireRuntime(runtime).sync.refresh();
    return { devices: snapshot.locations.flatMap((location) => location.devices).length };
  },
};
