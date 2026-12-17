import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import PricingRevenueSuitePage from '/src/modules/hotel/pages/PricingRevenueSuitePage.jsx';
import { httpClient } from '/src/core/api/httpClient.js';
import { useAuthStore } from '/src/shared/store/authStore.js';
import '/src/index.css';

const ids = ['10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003'];
const properties = ids.map((id, index) => ({ id, name: ['Dummy Saved Hotel', 'Dummy Empty Hotel', 'Dummy Alternate Hotel'][index], city: 'Dummy' }));
const defaults = {
  [ids[0]]: [{ id: 'dummy-package-a', propertyId: ids[0], name: 'Saved two-night package', price: '4200', durationNights: 2, description: null, includedServices: null, validFrom: null, validTo: null, isActive: true }],
  [ids[1]]: [],
  [ids[2]]: [{ id: 'dummy-package-c', propertyId: ids[2], name: 'Saved alternate package', price: '5000', durationNights: 3, includedServices: ['Breakfast'], isActive: true }],
};
window.qa = { ids, requests: [], writes: [], fail: {}, delays: {}, pending: {}, packages: JSON.parse(localStorage.getItem('qa07-browser-packages') || 'null') || defaults };
const business = { id: '20000000-0000-4000-8000-000000000001', name: 'Dummy Stays QA07', category: 'HOTEL' };
const user = { id: '30000000-0000-4000-8000-000000000001', name: 'Dummy Owner', business, businessId: business.id, businessCategory: 'HOTEL', membershipRole: 'OWNER' };
useAuthStore.getState().setAuth(user, 'qa07-dummy-only', null);
httpClient.defaults.adapter = async config => {
  const url = config.url.split('?')[0], propertyId = config.params?.propertyId;
  window.qa.requests.push({ url, propertyId });
  let data = [];
  if (url === '/business/hotel/properties') data = properties;
  if (url === '/business/hotel/packages') {
    if (config.method === 'post') {
      const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
      window.qa.writes.push({ propertyId, ...body });
      const saved = { id: `dummy-new-${window.qa.writes.length}`, propertyId, ...body, isActive: true };
      window.qa.packages[propertyId].push(saved);
      localStorage.setItem('qa07-browser-packages', JSON.stringify(window.qa.packages));
      data = saved;
    } else {
      if (window.qa.delays[propertyId]) await new Promise(resolve => { window.qa.pending[propertyId] = resolve; });
      if (window.qa.fail[propertyId]) throw { isAxiosError: true, config, response: { status: 500, data: { message: 'Fixture packages unavailable' } }, message: 'Fixture packages unavailable' };
      data = window.qa.packages[propertyId];
    }
  }
  if (url === '/business/hotel/revenue-analytics') data = null;
  return { data, status: 200, statusText: 'OK', headers: {}, config };
};
const params = new URLSearchParams(location.search);
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/hotel/room-pricing']}><Routes><Route path="/hotel/room-pricing" element={<PricingRevenueSuitePage defaultTab={params.get('tab') || 'room-pricing'} propertyIdOverride={params.get('property')} />} /></Routes></MemoryRouter>);
