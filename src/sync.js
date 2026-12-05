// -----------------------------------------------------------------------------
// Refresh loop: reads the Canary cloud and mirrors it into Gladys.
//
// One `refresh()` pass (every `poll_frequency` seconds):
//   - locations: publishes the monitoring mode, fires `mode_changed` when it
//     differs from the previous pass, `device_offline` when a device goes
//     offline;
//   - readings: publishes the sensors of each device;
//   - entries: a NEW entry of a device is a motion: publishes the motion
//     state, its thumbnail as the camera image, and fires `motion_detected`.
// The first pass only records the baseline: no event for what already was.
// A failure of one part never blocks the others.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import {
  FEATURE,
  LOCATION_TYPE,
  CAMERA_TYPE,
  READING_FEATURES,
  buildDiscoveredDevices,
  cameraExternalId,
  featureId,
  locationExternalId,
} from './devices/index.js';

const logger = createLogger({ name: 'sync' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const TRIGGERS = {
  MOTION_DETECTED: 'motion_detected',
  MODE_CHANGED: 'mode_changed',
  DEVICE_OFFLINE: 'device_offline',
};

// How long the motion state stays on after a detection.
const MOTION_CLEAR_MS = 30_000;

export function createSync({ gladys, client }) {
  let snapshot = { locations: [], readings: {} };
  const modes = new Map();
  const online = new Map();
  const lastEntries = new Map();
  const thumbnails = new Map();
  const timers = new Set();
  let baselined = false;

  const publish = (key, value) =>
    gladys.publishState(key, value).catch((err) => logger.error(`publishState ${key} failed`, err));

  const fire = (key, data) =>
    gladys
      .publishSceneEvent(key, data)
      .catch((err) => logger.error(`publishSceneEvent ${key} failed`, err));

  async function loadLocations() {
    const locations = await client.getLocations();
    const readings = {};
    for (const device of locations.flatMap((location) => location.devices)) {
      try {
        readings[device.uuid] = await client.getReadings(device.id);
      } catch (err) {
        logger.warn(`Readings of ${device.uuid} unavailable: ${err.message}`);
        readings[device.uuid] = snapshot.readings[device.uuid] ?? {};
      }
    }
    snapshot = { locations, readings };
    return snapshot;
  }

  /** Fetch the cloud and build the discovery payload. */
  async function discover() {
    return buildDiscoveredDevices(gladys, await loadLocations());
  }

  function trackLocations() {
    for (const location of snapshot.locations) {
      const locationId = locationExternalId(gladys, location.id);
      const mode = location.currentMode ?? location.mode;
      if (mode) {
        publish(featureId(gladys, LOCATION_TYPE, location.id, FEATURE.MODE), { text: mode });
      }
      if (baselined && mode && modes.has(location.id) && modes.get(location.id) !== mode) {
        fire(TRIGGERS.MODE_CHANGED, { device: locationId, mode, location: location.name });
      }
      if (mode) {
        modes.set(location.id, mode);
      }
      for (const device of location.devices) {
        if (baselined && online.get(device.uuid) === true && !device.online) {
          fire(TRIGGERS.DEVICE_OFFLINE, {
            device: cameraExternalId(gladys, device.uuid),
            device_name: device.name,
            location: location.name,
          });
        }
        online.set(device.uuid, device.online);
      }
    }
  }

  function publishReadings() {
    for (const [uuid, values] of Object.entries(snapshot.readings)) {
      for (const [reading, key] of Object.entries(READING_FEATURES)) {
        const value = Number(values[reading]);
        if (reading in values && Number.isFinite(value)) {
          publish(featureId(gladys, CAMERA_TYPE, uuid, key), value);
        }
      }
    }
  }

  async function onMotion(location, device, entry) {
    const motionId = featureId(gladys, CAMERA_TYPE, device.uuid, FEATURE.MOTION);
    await publish(motionId, 1);
    const timer = setTimeout(() => {
      timers.delete(timer);
      publish(motionId, 0);
    }, MOTION_CLEAR_MS);
    timer.unref?.();
    timers.add(timer);
    if (entry.thumbnail) {
      thumbnails.set(device.uuid, entry.thumbnail);
      try {
        await gladys.publishCameraImage(
          cameraExternalId(gladys, device.uuid),
          await client.getImage(entry.thumbnail),
        );
      } catch (err) {
        logger.warn(`Thumbnail of ${device.uuid} not published: ${err.message}`);
      }
    }
    // One event per detection, never one per refresh.
    await fire(TRIGGERS.MOTION_DETECTED, {
      device: cameraExternalId(gladys, device.uuid),
      device_name: device.name,
      location: location.name,
    });
  }

  async function trackEntries() {
    for (const location of snapshot.locations) {
      let entries;
      try {
        entries = await client.getEntries(location.id);
      } catch (err) {
        logger.warn(`Entries of ${location.id} unavailable: ${err.message}`);
        continue;
      }
      for (const device of location.devices) {
        const entry = entries.find((candidate) => candidate.deviceUuids.includes(device.uuid));
        if (!entry) {
          continue;
        }
        const previous = lastEntries.get(device.uuid);
        lastEntries.set(device.uuid, entry.id);
        if (entry.thumbnail) {
          thumbnails.set(device.uuid, entry.thumbnail);
        }
        if (baselined && previous !== undefined && previous !== entry.id) {
          await onMotion(location, device, entry);
        }
      }
    }
  }

  /** One pass. Throws only when the cloud itself is unreachable. */
  async function refresh() {
    await loadLocations();
    trackLocations();
    publishReadings();
    await trackEntries();
    baselined = true;
    return snapshot;
  }

  /** Fresh image of a camera: its latest motion thumbnail. */
  async function getImage(uuid) {
    const url = thumbnails.get(uuid);
    if (!url) {
      throw new Error('No image available for this camera yet');
    }
    return client.getImage(url);
  }

  function stop() {
    for (const timer of timers) {
      clearTimeout(timer);
    }
    timers.clear();
  }

  return {
    discover,
    refresh,
    getImage,
    stop,
    get snapshot() {
      return snapshot;
    },
  };
}
