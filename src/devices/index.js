// -----------------------------------------------------------------------------
// Gladys devices of the Canary integration.
//
//   - one `camera` device per Canary device (camera image, motion, and the
//     air/battery sensors the device actually reports);
//   - one `location` device per Canary location (its monitoring mode).
//
// External ids come from `gladys.externalIds(type, platformId)` with the
// UUID / id Canary gives: they never change, whatever the user renames.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const CAMERA_TYPE = 'camera';
export const LOCATION_TYPE = 'location';

// Feature keys: forever, Gladys keys the history on them.
export const FEATURE = {
  IMAGE: 'image',
  MOTION: 'motion',
  TEMPERATURE: 'temperature',
  HUMIDITY: 'humidity',
  AIR_QUALITY: 'air_quality',
  BATTERY: 'battery',
  MODE: 'mode',
};

// Canary reading name -> feature key, for the sensors a device may carry.
export const READING_FEATURES = {
  temperature: FEATURE.TEMPERATURE,
  humidity: FEATURE.HUMIDITY,
  air_quality: FEATURE.AIR_QUALITY,
  battery: FEATURE.BATTERY,
};

const SENSOR_FEATURES = {
  [FEATURE.TEMPERATURE]: {
    name: 'Temperature',
    category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.CELSIUS,
    min: -40,
    max: 100,
  },
  [FEATURE.HUMIDITY]: {
    name: 'Humidity',
    category: DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.PERCENT,
    min: 0,
    max: 100,
  },
  // Canary reports the air quality as a 0 (abnormal) to 1 (very good) index.
  [FEATURE.AIR_QUALITY]: {
    name: 'Air quality',
    category: DEVICE_FEATURE_CATEGORIES.AIRQUALITY_SENSOR,
    type: DEVICE_FEATURE_TYPES.AIRQUALITY_SENSOR.AQI,
    min: 0,
    max: 1,
  },
  [FEATURE.BATTERY]: {
    name: 'Battery',
    category: DEVICE_FEATURE_CATEGORIES.BATTERY,
    type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
    unit: DEVICE_FEATURE_UNITS.PERCENT,
    min: 0,
    max: 100,
  },
};

// Gladys stores name, min, max, read_only and has_feedback NOT NULL.
const feature = (ids, key, spec) => ({
  external_id: ids.feature(key),
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...spec,
});

export const cameraExternalId = (gladys, uuid) => gladys.externalIds(CAMERA_TYPE, uuid).device;
export const locationExternalId = (gladys, id) => gladys.externalIds(LOCATION_TYPE, id).device;
export const featureId = (gladys, type, platformId, key) =>
  gladys.externalIds(type, platformId).feature(key);

/**
 * Discovery payload of a Canary device. `readings` (latest value per sensor
 * type) tells which sensors this model carries.
 */
export function buildCameraDevice(gladys, device, readings = {}) {
  const ids = gladys.externalIds(CAMERA_TYPE, device.uuid);
  const sensors = Object.entries(READING_FEATURES)
    .filter(([reading]) => reading in readings)
    .map(([, key]) => feature(ids, key, SENSOR_FEATURES[key]));
  return {
    name: device.name,
    external_id: ids.device,
    features: [
      feature(ids, FEATURE.IMAGE, {
        name: 'Image',
        category: DEVICE_FEATURE_CATEGORIES.CAMERA,
        type: DEVICE_FEATURE_TYPES.CAMERA.IMAGE,
        min: 0,
        max: 0,
        keep_history: false,
      }),
      feature(ids, FEATURE.MOTION, {
        name: 'Motion',
        category: DEVICE_FEATURE_CATEGORIES.MOTION_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
        min: 0,
        max: 1,
      }),
      ...sensors,
    ],
  };
}

/** Discovery payload of a Canary location: its monitoring mode, as text. */
export function buildLocationDevice(gladys, location) {
  const ids = gladys.externalIds(LOCATION_TYPE, location.id);
  return {
    name: location.name,
    external_id: ids.device,
    features: [
      feature(ids, FEATURE.MODE, {
        name: 'Monitoring mode',
        category: DEVICE_FEATURE_CATEGORIES.TEXT,
        type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
        min: 0,
        max: 0,
      }),
    ],
  };
}

/**
 * All the devices of a snapshot `{ locations, readings }` (readings keyed by
 * Canary device uuid).
 */
export function buildDiscoveredDevices(gladys, { locations, readings }) {
  return locations.flatMap((location) => [
    buildLocationDevice(gladys, location),
    ...location.devices.map((device) => buildCameraDevice(gladys, device, readings[device.uuid])),
  ]);
}
