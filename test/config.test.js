import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the email and coerces the interval', () => {
  const config = normalizeConfig({
    username: ' me@example.com ',
    password: 'pw',
    poll_frequency: '120',
  });
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.poll_frequency, 120);
});

test('normalizeConfig falls back on a too short or invalid interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});
