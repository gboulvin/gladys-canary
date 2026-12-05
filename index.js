// -----------------------------------------------------------------------------
// Entry point of the Canary integration: SDK wiring only. The Canary cloud
// client lives in src/canary.js, the refresh loop in src/sync.js.
//
// Handlers are registered BEFORE connect(). The container environment
// (GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN, GLADYS_INTEGRATION_SELECTOR)
// is read by the SDK itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { CanaryClient } from './src/canary.js';
import { normalizeConfig } from './src/config.js';
import { cameraExternalId } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { createSync } from './src/sync.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';
import { msg } from './src/i18n.js';

const gladys = new GladysIntegration();

let config = normalizeConfig();
// { client, sync, timer } once an account is configured, null before.
let runtime = null;

function stopRuntime() {
  if (runtime) {
    clearInterval(runtime.timer);
    runtime.sync.stop();
    runtime = null;
  }
}

async function reportStatus(connected, error) {
  await gladys
    .setConnectionStatus(
      connected,
      connected
        ? undefined
        : msg(
            `Canary refused the connection: ${error}`,
            `Canary a refusé la connexion : ${error}`,
            `Canary hat die Verbindung abgelehnt: ${error}`,
            `Canary rechazó la conexión: ${error}`,
          ),
    )
    .catch(() => {});
}

// (Re)start from the current config: log in, publish the devices, then refresh
// every `poll_frequency` seconds.
async function startRuntime() {
  stopRuntime();
  if (!config.username || !config.password) {
    await reportStatus(false, 'no account');
    return;
  }
  const client = new CanaryClient(config);
  const sync = createSync({ gladys, client });
  try {
    await gladys.publishDiscoveredDevices(await sync.discover());
    await sync.refresh();
  } catch (err) {
    logger.error('Canary start failed', err);
    await reportStatus(false, err.message);
    return;
  }
  const timer = setInterval(() => {
    sync
      .refresh()
      .then(() => refreshWidgets(gladys))
      .catch((err) => logger.error('Canary refresh failed', err));
  }, config.poll_frequency * 1000);
  runtime = { client, sync, timer };
  await gladys.setConnectionStatus(true);
  refreshWidgets(gladys);
}

// --- Discovery -----------------------------------------------------------
gladys.onScanRequest(async () => {
  if (!runtime) {
    throw new Error('Canary is not configured');
  }
  await gladys.publishDiscoveredDevices(await runtime.sync.discover());
});

// --- Camera: a fresh image is the latest motion thumbnail ------------------
gladys.onGetImage(async (device) => {
  const uuid = runtime?.sync.snapshot.locations
    .flatMap((location) => location.devices)
    .find((candidate) => cameraExternalId(gladys, candidate.uuid) === device.external_id)?.uuid;
  if (!uuid) {
    throw new Error(`No camera for ${device.external_id}`);
  }
  return runtime.sync.getImage(uuid);
});

// --- Manifest action: test the account ----------------------------------------
gladys.onAction('test_connection', async () => {
  if (!config.username || !config.password) {
    return msg(
      'Fill in the Canary account first.',
      "Renseignez d'abord le compte Canary.",
      'Trage zuerst das Canary-Konto ein.',
      'Introduce primero la cuenta de Canary.',
    );
  }
  const locations = await new CanaryClient(config).getLocations();
  const count = locations.flatMap((location) => location.devices).length;
  return msg(
    `Connected: ${locations.length} location(s), ${count} device(s).`,
    `Connecté : ${locations.length} lieu(x), ${count} appareil(s).`,
    `Verbunden: ${locations.length} Standort(e), ${count} Gerät(e).`,
    `Conectado: ${locations.length} ubicación(es), ${count} dispositivo(s).`,
  );
});

// --- Scene actions and widgets -------------------------------------------------
for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, config, runtime }));
}
for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, config, runtime }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config, runtime }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  config = normalizeConfig(newConfig);
  await startRuntime();
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await startRuntime();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await reportStatus(false, err.message);
  }
});

gladys.on('disconnected', stopRuntime);
gladys.handleShutdown(stopRuntime);

logger.info('Starting the Canary integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
