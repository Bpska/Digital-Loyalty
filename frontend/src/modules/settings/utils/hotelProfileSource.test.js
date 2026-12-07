import test from 'node:test';
import assert from 'node:assert/strict';
import { hotelProfileSource } from './hotelProfileSource.js';

test('preserves edited business profile content and fills missing details from the existing hotel', () => {
  const result = hotelProfileSource({ id: 'branch', metadata: { description: 'Edited description', coverPhotos: [] } }, { property: { description: 'Old description', latitude: 20.3, longitude: 85.8, checkInTime: '15:00', checkOutTime: '10:00' }, media: [{ url: '/hotel/exterior.jpg', isCover: true }], profile: { tagline: 'By the sea' } });
  assert.equal(result.metadata.description, 'Edited description');
  assert.deepEqual(result.metadata.coverPhotos, []);
  assert.equal(result.latitude, 20.3);
  assert.equal(result.metadata.checkInTime, '15:00');
  assert.equal(result.metadata.tagline, 'By the sea');
});

test('loads real hotel cover images without duplicates or video files', () => {
  const result = hotelProfileSource({ metadata: {} }, { property: {}, profile: { coverImage: '/cover.jpg' }, media: [{ url: '/cover.jpg' }, { url: '/room.jpg' }, { url: '/video.mp4' }] });
  assert.deepEqual(result.metadata.coverPhotos, ['/cover.jpg', '/room.jpg']);
});
