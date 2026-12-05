// Fake Canary cloud: a `fetch` answering from canned data, no network.
const json = (body, status = 200, headers = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { getSetCookie: () => headers.cookies ?? [] },
  json: async () => body,
  arrayBuffer: async () => Buffer.from('jpeg-bytes'),
});

export const LOCATION = {
  id: 7,
  name: 'Home',
  mode: { name: 'home' },
  current_mode: { name: 'armed' },
  is_private: false,
  customers: [{ celsius: true }],
  devices: [
    { id: 11, uuid: 'aaaa-bbbb', name: 'Living room', device_type: { name: 'flex' }, online: true },
  ],
};

export function createFakeCanary(state = {}) {
  const canary = {
    calls: [],
    location: structuredClone(LOCATION),
    readings: [
      { sensor_type: { name: 'temperature' }, value: 21.5 },
      { sensor_type: { name: 'humidity' }, value: 40 },
      { sensor_type: { name: 'air_quality' }, value: 0.8 },
      { sensor_type: { name: 'temperature' }, value: 99 },
    ],
    entries: [],
    loginStatus: 200,
    ...state,
  };
  canary.fetch = async (url, options = {}) => {
    const method = options.method ?? 'GET';
    canary.calls.push({ method, url: String(url), options });
    const path = String(url);
    if (path.includes('/o/access_token/')) {
      return json({ access_token: 'token-1' }, canary.loginStatus);
    }
    if (path.includes('/v1/modes/')) {
      return json({
        objects: ['home', 'away', 'night'].map((name) => ({
          name,
          resource_uri: `/v1/modes/${name}/`,
        })),
      });
    }
    if (path.includes('/v1/locations/') && method === 'PATCH') {
      return json({});
    }
    if (path.includes('/v1/locations/')) {
      return json({ objects: [canary.location] });
    }
    if (path.includes('/v1/readings/')) {
      return json({ objects: canary.readings });
    }
    if (path.includes('my.canary.is/manifest.json')) {
      return json({}, 200, { cookies: ['XSRF-TOKEN=x1; Path=/', 'ssesyranac=s1; Path=/'] });
    }
    if (path.includes('/api/entries/')) {
      return json(canary.entries);
    }
    if (path.includes('thumb')) {
      return json({});
    }
    return json({}, 404);
  };
  return canary;
}
