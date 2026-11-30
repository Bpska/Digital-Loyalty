import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import { api, authRefreshClient } from '../src/lib/api.js';
class Storage {
  data = new Map();
  getItem(key) {
    return this.data.get(key) ?? null;
  }
  setItem(key, value) {
    this.data.set(key, value);
  }
  removeItem(key) {
    this.data.delete(key);
  }
}
globalThis.window = new EventTarget();
window.localStorage = new Storage();
const response = (config, data, status = 200) => ({
  status,
  data,
  config,
  headers: {},
});
const failure = (config, status) =>
  new AxiosError(
    'Request failed',
    'ERR_BAD_RESPONSE',
    config,
    null,
    response(config, {}, status)
  );
beforeEach(() => {
  window.localStorage.data.clear();
  window.localStorage.setItem('heylane_superadmin_token', 'old-access');
  window.localStorage.setItem('heylane_superadmin_refresh', 'refresh');
});
test('concurrent unauthorized requests share one token refresh and retry with the new access token', async () => {
  let refreshes = 0;
  api.defaults.adapter = async (config) => {
    if (config.headers.Authorization !== 'Bearer new-access')
      throw failure(config, 401);
    return response(config, { source: 'backend' });
  };
  authRefreshClient.defaults.adapter = async (config) => {
    refreshes++;
    await new Promise((resolve) => setTimeout(resolve, 20));
    return response(config, {
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });
  };
  const results = await Promise.all([
    api.get('/admin/stats'),
    api.get('/admin/users'),
  ]);
  assert.equal(refreshes, 1);
  assert.equal(results[0].source, 'backend');
  assert.equal(results[1].source, 'backend');
  assert.equal(
    window.localStorage.getItem('heylane_superadmin_refresh'),
    'new-refresh'
  );
});
test('an unavailable refresh endpoint keeps the saved session for reconnection', async () => {
  api.defaults.adapter = async (config) => {
    throw failure(config, 401);
  };
  authRefreshClient.defaults.adapter = async (config) => {
    throw failure(config, 503);
  };
  await assert.rejects(api.get('/admin/stats'));
  assert.equal(
    window.localStorage.getItem('heylane_superadmin_refresh'),
    'refresh'
  );
});
test('revoked refresh credentials clear the session', async () => {
  api.defaults.adapter = async (config) => {
    throw failure(config, 401);
  };
  authRefreshClient.defaults.adapter = async (config) => {
    throw failure(config, 401);
  };
  await assert.rejects(api.get('/admin/stats'));
  assert.equal(window.localStorage.getItem('heylane_superadmin_token'), null);
  assert.equal(window.localStorage.getItem('heylane_superadmin_refresh'), null);
});
test('login requests do not attach another stored administrator token', async () => {
  api.defaults.adapter = async (config) => {
    assert.equal(config.headers.Authorization, undefined);
    return response(config, { ok: true });
  };
  assert.deepEqual(await api.post('/auth/login', {}, { skipAuth: true }), {
    ok: true,
  });
});
