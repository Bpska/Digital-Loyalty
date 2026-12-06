import test from 'node:test';
import assert from 'node:assert/strict';
import { actionLabel, actorLabel, auditDate, changeRows, displayValue, exportAuditRows, outcomeLabel, sourceLabel } from '../src/lib/auditPresentation.js';

test('explains service and database activity without changing stored codes', () => {
  const event = { action: 'BUSINESSES_UPDATE' };
  assert.equal(actionLabel(event), 'Business updated');
  assert.equal(event.action, 'BUSINESSES_UPDATE');
  assert.equal(actionLabel({ action: 'BUSINESS_REGISTERED' }), 'Business registered');
  assert.equal(actionLabel({ action: 'sales_documents_INSERT' }), 'Sales document created');
  assert.equal(actionLabel({ action: 'STAFF_REMOVE' }), 'Staff member removed');
  assert.equal(actionLabel({ action: 'AUTH_LOGIN_FAILED' }), 'Sign-in failed');
  assert.equal(sourceLabel('OFFLINE_SYNC'), 'Offline sync');
});

test('shows real before and after values, including hidden and missing fields', () => {
  assert.deepEqual(changeRows({ changedFields: ['name', 'enabled', 'password_hash', 'notes'],
    before: { name: 'Old name', enabled: false, password_hash: '[REDACTED]' },
    after: { name: 'New name', enabled: true, password_hash: '[REDACTED]', notes: null } }), [
    { field: 'name', label: 'Name', before: 'Old name', after: 'New name' },
    { field: 'enabled', label: 'Enabled', before: 'No', after: 'Yes' },
    { field: 'password_hash', label: 'Password hash', before: 'Hidden for privacy', after: 'Hidden for privacy' },
    { field: 'notes', label: 'Notes', before: 'Not recorded', after: 'Empty' },
  ]);
});

test('handles creation, deletion, nested settings and old events without invented changes', () => {
  assert.equal(changeRows({ before: { name: 'Deleted product' } })[0].after, 'Not recorded');
  assert.equal(changeRows({ after: { name: 'Created product' } })[0].before, 'Not recorded');
  assert.deepEqual(changeRows({ before: { name: 'Same', updated_at: 'old' }, after: { name: 'Same', updated_at: 'new' } }), []);
  assert.equal(changeRows({ changedFields: ['settings.enabled'], before: { settings: { enabled: false } }, after: { settings: { enabled: true } } })[0].after, 'Yes');
  assert.equal(displayValue({ invoicePrefix: 'INV', enabled: true }), 'Invoice prefix: INV\nEnabled: Yes');
  assert.equal(outcomeLabel({ outcome: 'UNKNOWN' }), 'Not recorded');
  assert.equal(outcomeLabel({}), 'Not recorded');
  assert.equal(actorLabel({ sourcePanel: 'UNKNOWN' }), 'Not recorded');
});

test('exports readable fields and full record references instead of object placeholders', () => {
  const rows = exportAuditRows([{ id: 'event', businessCode: '482731650', businessName: 'Sunrise', actorName: 'Asha',
    actorRole: 'OWNER', action: 'BUSINESS_PROFILE_UPDATED', outcome: 'SUCCESS', sourcePanel: 'BUSINESS_PANEL',
    recordId: 'full-record-reference', before: { name: 'Old' }, after: { name: 'New' }, timestamp: '2026-12-04T10:20:30Z' }]);
  assert.equal(rows[0]['Activity'], 'Business profile updated');
  assert.equal(rows[0]['Performed by'], 'Asha');
  assert.equal(rows[0]['Record ID'], 'full-record-reference');
  assert.equal(rows[0]['Changes'], 'Name: Old → New');
  assert.ok(!JSON.stringify(rows).includes('[object Object]'));
  assert.equal(auditDate('bad date'), 'Time not recorded');
});
