import test from 'node:test';
import assert from 'node:assert/strict';
import { createBranchImageFailures } from './branchImageFailures.js';

test('failed image remains blocked across rerenders and page remounts', () => {
  const failures = createBranchImageFailures();
  failures.add('/uploads/branches/missing.jpg');
  for (let page = 0; page < 10; page++) assert.equal(failures.has('/uploads/branches/missing.jpg'), true);
  assert.equal(failures.has('/uploads/branches/replacement.jpg'), false);
});
test('failure memory is bounded and empty images need no request', () => {
  const failures = createBranchImageFailures(2);
  failures.add('');
  assert.equal(failures.has(''), false);
  failures.add('first'); failures.add('second'); failures.add('third');
  assert.equal(failures.has('first'), false);
  assert.equal(failures.has('second'), true);
  assert.equal(failures.has('third'), true);
});
