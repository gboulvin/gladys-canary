// -----------------------------------------------------------------------------
// Client of the Canary cloud API (the one the Canary apps use, and the Home
// Assistant integration through the `py-canary` library). Cloud only: there is
// no local API.
//
//   - login: OAuth2 password grant on api.canaryis.com. The client id and
//     secret below are the PUBLIC values of the Canary mobile app, not
//     secrets of this project;
//   - locations / modes / readings: REST on api.canaryis.com;
//   - entries (motion events with their thumbnails): my.canary.is, which also
//     wants the XSRF cookies of its manifest page.
//
// `fetch` is injected so the tests never touch the network. The token only
// lives in memory (never logged, never written to disk).
// -----------------------------------------------------------------------------

const URL_LOGIN = 'https://api.canaryis.com/o/access_token/';
const URL_API = 'https://api.canaryis.com/v1';
const URL_MANIFEST = 'https://my.canary.is/manifest.json';
const URL_ENTRIES = 'https://my.canary.is/api/entries/tl2/';

const CLIENT_ID = 'a183323eab0544d83808';
const CLIENT_SECRET = 'ba883a083b2d45fa7c6a6567ca7a01e473c3a269';
const USER_AGENT = 'Canary/5.9.0 (iPhone; iOS 15.4.1; Scale/3.00)';
const TIMEOUT_MS = 10_000;

// Monitoring modes a user can choose (the `name` of a Canary mode).
export const MODES = ['home', 'away', 'night'];
// Current modes in which the cameras record.
export const RECORDING_MODES = ['armed', 'disarmed'];

export class CanaryError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'CanaryError';
    this.status = status;
  }
}

export class CanaryClient {
  /**
   * @param {{ username: string, password: string, fetchImpl?: typeof fetch }} options
   */
  constructor({ username, password, fetchImpl = globalThis.fetch }) {
    this.username = username;
    this.password = password;
    this.fetch = fetchImpl;
    this.token = null;
    this.modes = null;
    this.web = null;
  }

  async login() {
    const body = new URLSearchParams({
      username: this.username,
      password: this.password,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      grant_type: 'password',
      scope: 'write',
    });
    const response = await this.fetch(URL_LOGIN, {
      method: 'POST',
      body,
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new CanaryError(`Canary login refused (HTTP ${response.status})`, response.status);
    }
    this.token = (await response.json()).access_token;
    this.modes = null;
    this.web = null;
  }

  // One authenticated call; an expired token (401) is renewed once.
  async call(method, url, { params, json, web = false } = {}, retried = false) {
    if (!this.token) {
      await this.login();
    }
    const headers = { 'User-Agent': USER_AGENT, Authorization: `Bearer ${this.token}` };
    if (web) {
      const session = await this.webSession();
      headers['X-XSRF-TOKEN'] = session.xsrf;
      headers.Cookie = `XSRF-TOKEN=${session.xsrf}; ssesyranac=${session.ssesyranac}`;
    }
    if (json !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const response = await this.fetch(`${url}${query}`, {
      method,
      headers,
      body: json === undefined ? undefined : JSON.stringify(json),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 401 && !retried) {
      this.token = null;
      return this.call(method, url, { params, json, web }, true);
    }
    if (!response.ok) {
      throw new CanaryError(`Canary API error (HTTP ${response.status})`, response.status);
    }
    return response;
  }

  async webSession() {
    if (!this.web) {
      const response = await this.fetch(URL_MANIFEST, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      const cookies = response.headers.getSetCookie?.() ?? [];
      const read = (name) => {
        const cookie = cookies.find((entry) => entry.startsWith(`${name}=`));
        return cookie ? cookie.slice(name.length + 1).split(';')[0] : '';
      };
      this.web = { xsrf: read('XSRF-TOKEN'), ssesyranac: read('ssesyranac') };
    }
    return this.web;
  }

  async getModes() {
    if (!this.modes) {
      const { objects } = await (await this.call('GET', `${URL_API}/modes/`)).json();
      this.modes = Object.fromEntries(objects.map((mode) => [mode.name, mode.resource_uri]));
    }
    return this.modes;
  }

  /** The locations with their devices and monitoring mode, in a flat shape. */
  async getLocations() {
    await this.getModes();
    const { objects } = await (await this.call('GET', `${URL_API}/locations/`)).json();
    return objects.map((location) => ({
      id: String(location.id),
      name: location.name,
      mode: location.mode?.name ?? null,
      currentMode: location.current_mode?.name ?? null,
      isPrivate: Boolean(location.is_private),
      isCelsius: (location.customers ?? []).some((customer) => customer?.celsius),
      devices: (location.devices ?? []).map((device) => ({
        id: String(device.id),
        uuid: String(device.uuid).replaceAll('-', ''),
        name: device.name,
        type: device.device_type?.name ?? device.device_type ?? null,
        online: Boolean(device.online),
      })),
    }));
  }

  async setLocationMode(locationId, modeName) {
    const modes = await this.getModes();
    if (!modes[modeName]) {
      throw new CanaryError(`Unknown Canary mode: ${modeName}`);
    }
    await this.call('PATCH', `${URL_API}/locations/${locationId}/`, {
      json: { mode: modes[modeName], is_private: false },
    });
  }

  /** Latest reading of each sensor type of a device (last 5 minutes): `{ temperature: 21.3 }`. */
  async getReadings(deviceId) {
    const end = new Date();
    const start = new Date(end.getTime() - 5 * 60 * 1000);
    const iso = (date) => date.toISOString().replace(/\.\d+Z$/, 'Z');
    const { objects } = await (
      await this.call('GET', `${URL_API}/readings/`, {
        params: { created__range: `${iso(start)},${iso(end)}`, device: deviceId, limit: '0' },
      })
    ).json();
    const latest = {};
    for (const reading of objects) {
      const type = reading.sensor_type?.name;
      if (type && !(type in latest)) {
        latest[type] = reading.value;
      }
    }
    return latest;
  }

  /** Entries (motion events) of the last 24 hours of a location, newest first. */
  async getEntries(locationId) {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    const response = await this.call('GET', `${URL_ENTRIES}${locationId}`, {
      params: { start: start.toISOString(), end: end.toISOString() },
      web: true,
    });
    return (await response.json()).map((entry) => ({
      id: String(entry.id),
      startTime: entry.start_time ?? '',
      deviceUuids: (entry.device_uuids ?? []).map((uuid) => uuid.replaceAll('-', '')),
      thumbnail: entry.thumbnails?.[0]?.signed_url ?? null,
    }));
  }

  /** Download a signed thumbnail URL as the SDK image format (`image/jpg;base64,...`). */
  async getImage(url) {
    const response = await this.fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      throw new CanaryError(`Thumbnail download failed (HTTP ${response.status})`, response.status);
    }
    return `image/jpg;base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`;
  }
}
