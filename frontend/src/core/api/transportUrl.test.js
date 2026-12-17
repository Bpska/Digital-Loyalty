import test from 'node:test';
import assert from 'node:assert/strict';
import { transportUrl } from './transportUrl.js';
const secure = { protocol: 'https:', hostname: '16.179.61.140' };

test('legacy own-host API and uploads use same-origin HTTPS proxy including query', () => {
  assert.equal(transportUrl('http://16.179.61.140:6003/api/v1/auth/login?x=1', secure), '/api/v1/auth/login?x=1');
  assert.equal(transportUrl('http://16.179.61.140/uploads/logo.jpg?v=2', secure), '/uploads/logo.jpg?v=2');
});
test('absolute external HTTP endpoints and assets upgrade before a request is made', () => {
  assert.equal(transportUrl('http://images.example.com/photo.png', secure), 'https://images.example.com/photo.png');
  assert.equal(transportUrl('http://bad host/photo.png', secure), 'https://bad host/photo.png');
});
test('same-origin paths, valid HTTPS and local HTTP development are preserved', () => {
  for (const url of ['/api/v1', '/uploads/logo.jpg', 'https://images.example.com/a', null, undefined]) assert.equal(transportUrl(url, secure), url);
  assert.equal(transportUrl('http://localhost:4001/api/v1', { protocol: 'http:' }), 'http://localhost:4001/api/v1');
});
