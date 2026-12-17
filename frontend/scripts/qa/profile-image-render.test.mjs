import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { branchImageFailures } from '../../src/shared/utils/branchImageFailures.js';
import * as bridge from '../../src/modules/settings/utils/mobilePreviewBridge.js';
import * as privateMedia from '../../src/modules/hotel/utils/privateMedia.js';

const require = createRequire(new URL('../../package.json', import.meta.url));
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
async function component(relative, dependencies) {
  const source = await readFile(new URL(relative, import.meta.url), 'utf8');
  const code = ts.transpileModule(source.replaceAll('import.meta', '({env:{DEV:false},hot:null})'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', code)(name => dependencies[name] || require(name), module, module.exports);
  return module.exports.default;
}
const BranchImage = await component('../../src/shared/components/BranchImage.jsx', {
  '@/core/api/httpClient': { getImageUrl: value => value },
  '../utils/branchImageFailures': { branchImageFailures },
});
const Preview = await component('../../src/modules/settings/components/MobileBusinessAppPreview.jsx', {
  '@/core/api/httpClient': { getImageUrl: value => value, httpClient: { request: () => { throw new Error('Unexpected API request during render'); } } },
  '../utils/mobilePreviewBridge': bridge,
});
const HotelMedia = await component('../../src/modules/hotel/components/HotelMedia.jsx', {
  '@/core/api/httpClient': { getImageUrl: value => value, getAuthAccessToken: () => null, httpClient: {} },
  '@/shared/store/authStore': { useAuthStore: selector => selector({ user: { id: 'dummy-owner', businessId: 'dummy-hotel' } }) },
  '../utils/privateMedia': privateMedia,
});
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));

test('empty and failed branch images render an inline placeholder with no image request', () => {
  branchImageFailures.add('/uploads/branches/qa03-missing.jpg');
  for (const src of ['', '/uploads/branches/qa03-missing.jpg']) {
    const html = render(BranchImage, { src, alt: 'Dummy branch', className: 'h-9 w-9' });
    assert.match(html, /Dummy branch unavailable/);
    assert.match(html, /h-9 w-9/);
    assert.doesNotMatch(html, /<img/);
  }
});
test('valid saved images and a replacement use their own source and keep card sizing', () => {
  for (const src of ['/uploads/branches/qa03-existing.jpg', '/uploads/branches/qa03-new-upload.jpg']) {
    const html = render(BranchImage, { src, alt: 'Branch logo', className: 'h-9 w-9 object-cover' });
    assert.match(html, /<img/);
    assert.ok(html.includes(src));
    assert.match(html, /object-cover/);
  }
});
test('custom brand placeholder does not create a fallback network request', () => {
  const html = render(BranchImage, { src: '', alt: 'Dummy hotel', fallback: React.createElement('svg', { 'data-brand-placeholder': true }) });
  assert.match(html, /data-brand-placeholder/);
  assert.doesNotMatch(html, /<img/);
});
test('Café and Stays preview render without randomUUID or any Crypto API', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  try {
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    for (const category of ['CAFE', 'HOTEL']) {
      const html = render(Preview, { category, data: { name: 'Dummy profile' } });
      assert.match(html, /Customer app preview/);
      assert.match(html, /Preparing the app preview/);
    }
  } finally {
    if (previous) Object.defineProperty(globalThis, 'crypto', previous);
    else delete globalThis.crypto;
  }
});
test('private room/category media starts with sized placeholders and never emits a raw upload img URL', () => {
  for (const className of ['w-full h-24 object-cover', 'w-full h-36 object-cover']) {
    const html = render(HotelMedia, { media: { id: '10000000-0000-4000-8000-000000000001', url: '/uploads/hotel/private.png' }, alt: 'Dummy hotel photo', className });
    assert.match(html, /hotel-media-placeholder/);
    assert.ok(html.includes(className));
    assert.doesNotMatch(html, /<img|\/uploads\/hotel/);
  }
});
test('unsaved local photo previews render without fetching an authenticated URL', () => {
  const html = render(HotelMedia, { media: { previewUrl: 'blob:dummy-local-preview' }, alt: 'Local preview' });
  assert.match(html, /src="blob:dummy-local-preview"/);
});
