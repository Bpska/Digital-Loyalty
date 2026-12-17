import test from 'node:test';
import assert from 'node:assert/strict';
import { privateHotelMediaEndpoint, loadPrivateHotelMedia } from './privateMedia.js';
const id = '0199f04c-9b7a-7000-8000-000000000001';

test('private saved photos use the asset endpoint, not a URL containing credentials', () => {
  for (const url of ['/uploads/hotel/photo.jpg', 'http://16.179.61.140/uploads/hotel/photo.jpg']) assert.equal(privateHotelMediaEndpoint({ id, url }), `/business/hotel/private-media/${id}`);
  assert.equal(privateHotelMediaEndpoint({ id, key: '/uploads/hotel/legacy.jpg' }), `/business/hotel/private-media/${id}`);
});
test('missing media ids fail closed; local draft blobs and external photos do not receive bearer URLs', () => {
  assert.equal(privateHotelMediaEndpoint({ url: '/uploads/hotel/photo.jpg' }), false);
  assert.equal(privateHotelMediaEndpoint({ id: '../other', url: '/uploads/hotel/photo.jpg' }), false);
  for (const url of ['blob:local-draft', 'data:image/png;base64,abc', 'https://images.example.com/photo.jpg', '']) assert.equal(privateHotelMediaEndpoint({ url }), null);
});
test('uses existing client blob/refresh support, preserves abort signal and returns bytes', async () => {
  const blob = new Blob(['dummy-photo'], { type: 'image/png' });
  const controller = new AbortController();
  const calls = [];
  const client = { get: async (...args) => { calls.push(args); return { success: true, data: blob }; } };
  assert.equal(await loadPrivateHotelMedia(client, `/business/hotel/private-media/${id}`, controller.signal), blob);
  assert.deepEqual(calls[0], [`/business/hotel/private-media/${id}`, { responseType: 'blob', signal: controller.signal }]);
});
test('unauthorized and missing media failures propagate to the placeholder without a retry loop', async () => {
  for (const status of [401, 403, 404]) {
    let calls = 0;
    const client = { get: async () => { calls++; throw Object.assign(new Error('Not available'), { status }); } };
    await assert.rejects(loadPrivateHotelMedia(client, '/business/hotel/private-media/id'), /Not available/);
    assert.equal(calls, 1);
  }
  await assert.rejects(loadPrivateHotelMedia({ get: async () => new Blob([]) }, 'id'), /could not be loaded/);
});
