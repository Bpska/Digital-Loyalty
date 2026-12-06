const labels = {
  businesses: 'Business', business: 'Business', branches: 'Branch', branch: 'Branch',
  users: 'User', user: 'User', memberships: 'Team member', membership: 'Team member',
  staff: 'Staff member', platform_staff: 'Internal staff', sales_documents: 'Sales document', salesdocument: 'Sales document',
  sales_lines: 'Sale item', billing_payments: 'Payment', billingpayment: 'Payment',
  items: 'Product', item: 'Product', item_variants: 'Product variant',
  module_settings: 'Module setting', business_tax_profiles: 'Tax profile',
  offline_operations: 'Offline operation', authsession: 'Sign-in session',
};

export function readableLabel(value) {
  if (!value) return 'Not recorded';
  const text = String(value);
  return labels[text.toLowerCase()] || text.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_.-]+/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase());
}

export function actionLabel(event) {
  const action = String(event.action || '');
  const known = {
    BUSINESS_REGISTERED: 'Business registered', BUSINESS_CREATE: 'Business created',
    BUSINESS_PROFILE_UPDATED: 'Business profile updated', AUTH_LOGIN: 'Signed in',
    AUTH_LOGIN_FAILED: 'Sign-in failed', AUTH_PASSWORD_CHANGED: 'Password changed',
    AUTH_PASSWORD_CHANGE_FAILED: 'Password change failed', USER_PROFILE_UPDATED: 'User profile updated',
    SALE_FINALIZED: 'Sale finalized', BUSINESS_DELETE: 'Business suspended',
    BUSINESS_STATUS_ACTIVE: 'Business activated', BUSINESS_STATUS_SUSPENDED: 'Business suspended',
    BUSINESS_STATUS_PENDING: 'Business marked as pending', BUSINESS_STATUS_DELETED: 'Business marked as deleted',
    STAFF_INVITED: 'Internal staff invited', STAFF_ROLE_UPDATED: 'Internal staff role updated',
    STAFF_PERMISSIONS_UPDATED: 'Internal staff permissions updated', STAFF_DEACTIVATED: 'Internal staff deactivated',
    STAFF_REACTIVATED: 'Internal staff reactivated', STAFF_DELETED: 'Internal staff deleted',
    STAFF_PROFILE_UPDATED: 'Internal staff profile updated',
  };
  if (known[action]) return known[action];
  const match = action.match(/^(.*?)[_.](INSERT|CREATE|CREATED|UPDATE|UPDATED|DELETE|DELETED|REMOVE|REMOVED|EXPORT|EXPORTED)$/i);
  if (match) {
    const verb = { INSERT: 'created', CREATE: 'created', CREATED: 'created', UPDATE: 'updated', UPDATED: 'updated',
      DELETE: 'deleted', DELETED: 'deleted', REMOVE: 'removed', REMOVED: 'removed', EXPORT: 'exported', EXPORTED: 'exported' }[match[2].toUpperCase()];
    return `${readableLabel(match[1])} ${verb}`;
  }
  return readableLabel(action);
}

export function outcomeLabel(event) {
  return ({ SUCCESS: 'Successful', FAILURE: 'Failed', DENIED: 'Access denied', UNKNOWN: 'Not recorded' })[
    event.outcome || event.status] || 'Not recorded';
}

export function actorLabel(event) {
  return event.actorName || (event.actorId ? 'User (name unavailable)' : event.sourcePanel === 'UNKNOWN' ? 'Not recorded' : 'System');
}

export function sourceLabel(value) {
  return ({ BUSINESS_PANEL: 'Business Panel', MASTER_PANEL: 'Master Panel', MOBILE_APP: 'Mobile app',
    OFFLINE_SYNC: 'Offline sync', SYSTEM: 'System process', UNKNOWN: 'Not recorded' })[value] || readableLabel(value);
}

export function displayValue(value) {
  if (value === undefined) return 'Not recorded';
  if (value === null || value === '') return 'Empty';
  if (value === '[REDACTED]') return 'Hidden for privacy';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length ? value.map(displayValue).join('\n') : 'Empty list';
  if (typeof value === 'object') return Object.entries(value).map(([key, item]) => `${readableLabel(key)}: ${displayValue(item)}`).join('\n') || 'Empty';
  return String(value);
}

function fieldValue(object, field) {
  if (!object || typeof object !== 'object') return undefined;
  if (Object.hasOwn(object, field)) return object[field];
  return field.split('.').reduce((value, key) => value?.[key], object);
}

export function changeRows(event) {
  const before = event.before && typeof event.before === 'object' ? event.before : {};
  const after = event.after && typeof event.after === 'object' ? event.after : {};
  const fields = event.changedFields?.length ? event.changedFields :
    [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(field =>
      JSON.stringify(before[field]) !== JSON.stringify(after[field]));
  return fields.filter(field => !['created_at', 'updated_at', 'createdAt', 'updatedAt'].includes(field))
    .map(field => ({ field, label: readableLabel(field),
      before: displayValue(fieldValue(before, field)), after: displayValue(fieldValue(after, field)) }));
}

export function eventSummary(event) {
  const fields = changeRows(event).map(row => row.label);
  if (!fields.length) return 'Open details to see the available information.';
  return `${fields.slice(0, 3).join(', ')}${fields.length > 3 ? ` and ${fields.length - 3} more` : ''}`;
}

export function auditDate(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Time not recorded';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' }).format(new Date(value));
}

export function exportAuditRows(events) {
  return events.map(event => ({ 'Business ID': event.businessCode || '', Business: event.businessName || 'Platform',
    Time: auditDate(event.timestamp), 'Performed by': actorLabel(event), Role: readableLabel(event.actorRole),
    'Activity': actionLabel(event), 'Result': outcomeLabel(event), 'From': sourceLabel(event.sourcePanel),
    'Record type': readableLabel(event.entityType), 'Record ID': event.recordId || event.entityId || '',
    Changes: changeRows(event).map(row => `${row.label}: ${row.before} → ${row.after}`).join('; '),
    'Event ID': event.id,
  }));
}
