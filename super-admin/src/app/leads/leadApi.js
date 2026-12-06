import { api } from '../../lib/api';
export const leadApi = {
  list: params => api.get('/admin/leads', { params }),
  options: () => api.get('/admin/leads/options'),
  duplicates: params => api.get('/admin/leads/duplicates', { params }),
  overview: params => api.get('/admin/leads/overview', { params }),
  businessOverview: params => api.get('/admin/leads/business-overview', { params }),
  businessDrilldown: params => api.get('/admin/leads/business-overview/drilldown', { params }),
  create: data => api.post('/admin/leads', data),
  detail: (id, page = 1) => api.get(`/admin/leads/${id}`, { params: { page } }),
  update: (id, data) => api.patch(`/admin/leads/${id}`, data),
  assign: (id, assignedUserId) => api.patch(`/admin/leads/${id}/assignment`, { assignedUserId }),
  call: (id, data) => api.post(`/admin/leads/${id}/calls`, data),
};
export const INTERESTS = ['NOT_ASSESSED', 'INTERESTED', 'MAYBE_INTERESTED', 'NOT_INTERESTED'];
export const STAGES = ['NEW', 'CONTACTED', 'FOLLOW_UP', 'CONVERTED', 'CLOSED'];
export const RESULTS = ['ANSWERED', 'NO_ANSWER', 'BUSY', 'WRONG_NUMBER', 'CALLBACK_REQUESTED'];
export const metricLabels = { total: 'Total Leads', new: 'New Leads', attempts: 'Cold Call Attempts', reached: 'Leads Reached', interested: 'Interested Leads', notInterested: 'Not Interested Leads', due: 'Follow-ups Due', converted: 'Converted Leads' };
export const businessMetricLabels = {
  totalRegistered: 'Total Registered Businesses',
  newRegistrations: 'New Business Registrations',
  businessesPaid: 'Businesses That Paid',
  paymentsReceived: 'Business Payments Received',
  activeBusinesses: 'Active Businesses',
  deactivatedBusinesses: 'Deactivated Businesses',
};
export const localDate = value => {
  if (!value) return '';
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
