import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../package.json', import.meta.url));
const ts = require('typescript'), React = require('react');
const source = await readFile(new URL('../../src/modules/hotel/components/HotelSeasonalPrices.jsx', import.meta.url), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
const module = { exports: {} };
new Function('require', 'module', 'exports', code)(require, module, module.exports);
const render = props => require('react-dom/server').renderToStaticMarkup(React.createElement(module.exports.default, { propertyId: 'hotel-a', rules: [], loading: false, error: '', ...props }));

test('accessible empty property displays the exact seasonal empty state', () => {
  assert.match(render({}), /No seasonal pricing yet\./);
});
test('saved fixed and percentage prices render with missing optional details', () => {
  const html = render({ rules: [
    { id: 'fixed', name: 'Saved festive price', startDate: '2030-12-01', endDate: '2030-12-10', adjustmentType: 'FIXED_PRICE', adjustmentValue: '4200', roomTypeName: null, description: null },
    { id: 'percent', name: 'Saved weekend surge', startDate: '2030-12-11', endDate: '2030-12-12', adjustmentType: 'PERCENT_INCREASE', adjustmentValue: '15', isActive: false },
  ] });
  assert.match(html, /Saved festive price/); assert.match(html, /4,200/); assert.match(html, /15%/);
  assert.match(html, /All Room Categories/); assert.match(html, /Disabled/);
  assert.doesNotMatch(html, /No seasonal pricing yet/);
});
test('loading and genuine failures show status or retry rather than empty data', () => {
  assert.match(render({ loading: true }), /Loading seasonal pricing/);
  const html = render({ error: 'Could not load seasonal pricing' });
  assert.match(html, /Retry seasonal pricing/); assert.doesNotMatch(html, /No seasonal pricing yet/);
  assert.match(render({ propertyId: '' }), /Choose a property/);
});
