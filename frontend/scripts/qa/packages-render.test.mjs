import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../package.json', import.meta.url));
const ts = require('typescript'), React = require('react');
const source = await readFile(new URL('../../src/modules/hotel/components/HotelPackages.jsx', import.meta.url), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
const module = { exports: {} };
new Function('require', 'module', 'exports', code)(require, module, module.exports);
const render = props => require('react-dom/server').renderToStaticMarkup(React.createElement(module.exports.default, { propertyId: 'hotel-a', packages: [], loading: false, error: '', ...props }));

test('accessible empty property displays the exact packages empty state', () => {
  assert.match(render({}), /No packages yet\./);
});
test('canonical saved amounts/durations render while optional fields are absent', () => {
  const html = render({ packages: [{ id: 'package-a', name: 'Saved stay package', price: '4200', durationNights: 2, description: null, roomTypeId: null, includedServices: null, validFrom: null, validTo: null, isActive: true }] });
  assert.match(html, /Saved stay package/); assert.match(html, /4,200/); assert.match(html, /Duration: 2 night/);
  assert.doesNotMatch(html, /NaN|No packages yet/);
});
test('legacy malformed service entries do not crash package rendering', () => {
  const html = render({ packages: [{ id: 'package-a', name: 'Dummy', price: 100, includedServices: ['Breakfast', { invalid: true }], validTo: '2030-01-01' }] });
  assert.match(html, /Breakfast/); assert.match(html, /Until 2030-01-01/);
  assert.doesNotMatch(html, /invalid/);
});
test('loading and real failures show status/retry instead of no packages', () => {
  assert.match(render({ loading: true }), /Loading packages/);
  const html = render({ error: 'Could not load packages' });
  assert.match(html, /Retry packages/); assert.doesNotMatch(html, /No packages yet/);
  assert.match(render({ propertyId: '' }), /Choose a property/);
});
test('management controls remain available in the existing packages view', () => {
  const html = render({ embedded: true, packages: [{ id: 'package-a', name: 'Dummy', price: 100, isActive: true }], onToggle() {}, onDelete() {} });
  assert.match(html, /Disable package/); assert.match(html, /Delete package/);
});
