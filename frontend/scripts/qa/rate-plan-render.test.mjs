import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../package.json', import.meta.url));
const ts = require('typescript'), React = require('react');
const source = await readFile(new URL('../../src/modules/hotel/components/HotelRatePlans.jsx', import.meta.url), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
const module = { exports: {} };
new Function('require', 'module', 'exports', code)(require, module, module.exports);
const render = props => require('react-dom/server').renderToStaticMarkup(React.createElement(module.exports.default, { propertyId: 'hotel-a', plans: [], loading: false, error: '', ...props }));

test('accessible empty property displays the required empty state', () => {
  assert.match(render({}), /No rate plans yet\./);
});
test('saved plans display their own names and policy details', () => {
  const html = render({ plans: [{ id: 'plan-a', name: 'Saved Flexible', mealPlan: 'EP', refundable: true, isActive: true }] });
  assert.match(html, /Saved Flexible/); assert.match(html, /Refundable/);
  assert.doesNotMatch(html, /No rate plans yet/);
});
test('loading and access errors never masquerade as an empty result', () => {
  const loading = render({ loading: true });
  assert.match(loading, /Loading rate plans/); assert.doesNotMatch(loading, /No rate plans yet/);
  const error = render({ error: 'Property not found' });
  assert.match(error, /Property not found/); assert.match(error, /Retry rate plans/); assert.doesNotMatch(error, /No rate plans yet/);
  assert.match(render({ propertyId: '' }), /Choose a property/);
});
