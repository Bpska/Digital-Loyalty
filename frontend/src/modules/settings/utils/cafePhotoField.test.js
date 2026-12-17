import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cafePhotoField } from './cafePhotoField.js';

test('cafe field uses the published photo while keeping branding separate', () => {
  const field = cafePhotoField('CAFE', { cafePhotoUrl: '/new.jpg', logoUrl: '/logo.png', coverPhotos: ['/cover.jpg'] });
  assert.equal(field.label, 'Café Photo');
  assert.equal(field.field, 'cafePhotoUrl');
  assert.equal(field.previewUrl, '/new.jpg');
});
test('existing cafe cover, legacy cover, logo and empty fallbacks are preserved', () => {
  assert.equal(cafePhotoField('CAFE', { coverPhotos: ['/cover.jpg'], logoUrl: '/logo.png' }).previewUrl, '/cover.jpg');
  assert.equal(cafePhotoField('CAFE', { legacyCoverUrl: '/old.jpg', logoUrl: '/logo.png' }).previewUrl, '/old.jpg');
  assert.equal(cafePhotoField('CAFE', { logoUrl: '/logo.png' }).previewUrl, '/logo.png');
  assert.equal(cafePhotoField('CAFE', {}).previewUrl, '');
});
test('reopening/replacing a cafe photo reads the new saved URL', () => {
  assert.equal(cafePhotoField('CAFE', { cafePhotoUrl: '/replacement.jpg' }).previewUrl, '/replacement.jpg');
});
for (const category of ['HOTEL', 'SALON', 'RESTAURANT', 'GROCERY', 'HOTEL & CAFE']) {
  test(`${category} keeps the existing logo field and ignores cafe-only media`, () => {
    const field = cafePhotoField(category, { logoUrl: '/logo.png', cafePhotoUrl: '/cafe.jpg' });
    assert.equal(field.label, 'Business Logo');
    assert.equal(field.field, 'logoUrl');
    assert.equal(field.previewUrl, '/logo.png');
  });
}
