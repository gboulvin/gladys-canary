// -----------------------------------------------------------------------------
// Dashboard widget `canary_status`: per location, its monitoring mode with
// shortcut buttons, and per device its connection, as declarative components
// the core renders with its own theme.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { MODES, RECORDING_MODES } from './canary.js';
import { FEATURE, CAMERA_TYPE, featureId, locationExternalId } from './devices/index.js';
import { MODE_LABELS, msg } from './i18n.js';
import { describeMode, setMonitoringMode } from './scenes.js';

const logger = createLogger({ name: 'widgets' });

export const CANARY_STATUS_WIDGET = 'canary_status';

const NOT_CONFIGURED = msg(
  'Fill in your Canary account in the integration settings.',
  "Renseignez votre compte Canary dans les réglages de l'intégration.",
  'Trage dein Canary-Konto in den Einstellungen der Integration ein.',
  'Introduce tu cuenta de Canary en los ajustes de la integración.',
);
const ONLINE = msg('Online', 'En ligne', 'Online', 'En línea');
const OFFLINE = msg('Offline', 'Hors ligne', 'Offline', 'Sin conexión');

const MODE_BUTTON = {
  home: 'secondary',
  away: 'primary',
  night: 'secondary',
};

export const WIDGETS = {
  [CANARY_STATUS_WIDGET]: {
    async get(gladys, { runtime }) {
      logger.debug(`onWidgetGet <- ${CANARY_STATUS_WIDGET}`);
      const locations = runtime?.sync.snapshot.locations ?? [];
      if (locations.length === 0) {
        return { ttl_seconds: 60, components: [{ type: 'text', text: NOT_CONFIGURED }] };
      }
      const components = [];
      for (const location of locations) {
        const mode = location.currentMode ?? location.mode;
        const recording = RECORDING_MODES.includes(mode);
        components.push({ type: 'text', text: location.name, variant: 'heading' });
        components.push({
          type: 'status',
          items: [
            {
              label: msg('Mode', 'Mode', 'Modus', 'Modo'),
              icon: 'shield',
              value: MODE_LABELS[mode] ?? mode ?? '-',
              color: recording ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
            },
            ...location.devices.map((device) => ({
              label: device.name,
              icon: 'video',
              value: device.online ? ONLINE : OFFLINE,
              color: device.online ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
            })),
          ],
        });
        // Live tiles: they follow the published states, no refresh needed.
        for (const device of location.devices) {
          if ('temperature' in (runtime.sync.snapshot.readings[device.uuid] ?? {})) {
            components.push({
              type: 'value',
              label: device.name,
              icon: 'thermometer',
              device_feature: featureId(gladys, CAMERA_TYPE, device.uuid, FEATURE.TEMPERATURE),
            });
          }
        }
        for (const mode of MODES) {
          components.push({
            type: 'button',
            label: MODE_LABELS[mode],
            icon: 'shield',
            style: MODE_BUTTON[mode],
            // Params are declared here and sent back as-is.
            action: {
              // Action keys are unique within a widget: one per location and mode.
              key: `mode_${mode}_${location.id}`,
              params: { device: locationExternalId(gladys, location.id), mode },
            },
          });
        }
      }
      return { ttl_seconds: 120, components };
    },

    async action(gladys, { actionKey, params, runtime }) {
      logger.info(`onWidgetAction <- ${CANARY_STATUS_WIDGET}.${actionKey}`);
      if (actionKey.startsWith('mode_')) {
        const location = await setMonitoringMode(gladys, runtime, params.device, params.mode);
        return describeMode(location, params.mode);
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
