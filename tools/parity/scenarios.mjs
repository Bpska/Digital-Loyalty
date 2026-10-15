export default [
  { name: 'health', method: 'GET', path: '/health' },
  { name: 'login validation', method: 'POST', path: '/api/v1/auth/login', body: {} },
  { name: 'missing customer auth', method: 'GET', path: '/api/v1/customer/profile' },
  { name: 'missing checkin auth', method: 'GET', path: '/api/v1/checkins/history' },
  { name: 'refresh without token', method: 'POST', path: '/api/v1/auth/refresh', body: {} }
];
