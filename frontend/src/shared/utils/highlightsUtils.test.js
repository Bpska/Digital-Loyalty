import test from 'node:test';
import assert from 'node:assert/strict';
import { isPhotoHighlightCandidate, extractPhotoUrls } from './highlightsUtils.js';

test('extracts deduplicated image photo URLs while ignoring video assets and empty entries', () => {
  assert.equal(isPhotoHighlightCandidate({ url: '/uploads/salon-services/cut.jpg', kind: 'IMAGE' }), true);
  assert.equal(isPhotoHighlightCandidate({ url: '/uploads/salon-services/tour.mp4', kind: 'VIDEO' }), false);
  assert.equal(isPhotoHighlightCandidate({ url: '/uploads/hotel/walk.webm', tag: 'VIDEO' }), false);
  assert.equal(isPhotoHighlightCandidate('data:image/jpeg;base64,/9j/4AAQ'), true);

  const result = extractPhotoUrls([
    { url: '/uploads/hotel/room.jpg', tag: 'Room Photo' },
    { url: '/uploads/hotel/room.jpg', tag: 'Bed' },
    { url: '/uploads/hotel/clip.mp4', tag: 'VIDEO' },
    '/uploads/branches/cafe.png',
    null,
  ]);
  assert.deepEqual(result, ['/uploads/hotel/room.jpg', '/uploads/branches/cafe.png']);
});
