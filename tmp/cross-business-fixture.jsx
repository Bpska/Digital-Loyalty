import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '/src/index.css';
import BusinessProfile from '/src/modules/settings/pages/HeyLanePageEditor.jsx';
import OwnerProfile from '/src/modules/settings/pages/AccountProfilePage.jsx';
import CafeDashboard from '/src/modules/restaurant/pages/RestaurantDashboardPage.jsx';
import HotelDashboard from '/src/modules/hotel/pages/HotelDashboardPage.jsx';
import { httpClient } from '/src/core/api/httpClient.js';
import { useAuthStore } from '/src/shared/store/authStore.js';
import { CAFE_NAV_MENUS, HOTEL_NAV_MENUS } from '/src/shared/components/layout/CafeOwnerTopBar.jsx';
const params = new URLSearchParams(location.search);
const category = params.get('category') || 'CAFE';
const name = category === 'HOTEL' ? 'Harbour House Hotel' : 'Morning Cup Cafe';
const user = { id: 'owner-qa', name: 'Business Owner', email: 'owner@example.test', phone: '+919876543210', businessId: category, businessCategory: category, business: { id: category, name, category }, memberships: [{ role: 'OWNER', business: { id: category, name, category } }] };
useAuthStore.setState({ user, fetchCurrentUser: async () => user });
window.navMenus = category === 'HOTEL' ? HOTEL_NAV_MENUS : CAFE_NAV_MENUS;
const property = { id: 'property-qa', businessId: category, name, category, checkInTime: '15:00', checkOutTime: '10:00', description: 'A welcoming stay by the harbour.', latitude: 20.3, longitude: 85.8 };
const imageUrl = 'http://127.0.0.1:5183/cafe_storefront_illustration.png';
const savedKey = `qa-business-${category}`;
const branch = JSON.parse(sessionStorage.getItem(savedKey) || 'null') || { id: 'branch-qa', name, business: user.business, isPrimary: true, addressLine1: 'Main Road', city: 'Bhubaneswar', state: 'Odisha', postalCode: '751024', latitude: 20.3, longitude: 85.8, metadata: { tagline: 'Your neighbourhood favourite', ...(category === 'HOTEL' ? {} : { description: 'Fresh coffee, food and friendly faces.', coverPhotos: [imageUrl] }), openingHours: Object.fromEntries(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(day => [day, { open: '09:00', close: '21:00', closed: false }])) } };
window.saved = null;
window.taxConfig = { registration: 'REGULAR', stateCode: '21', gstin: '21ABCDE1234F1Z5', defaultGstRate: 18, priceIncludesTax: false, configured: true };
httpClient.defaults.adapter = async config => {
  let data = [];
  const url = config.url;
  if (url === '/branches') data = [branch];
  if (url === '/auth/me') data = user;
  if (url === '/business/setup/tax') { if (config.method === 'patch') window.taxConfig = { ...JSON.parse(config.data), configured: true }; data = window.taxConfig; }
  if (url === '/branches/upload-media') { window.uploaded = JSON.parse(config.data); data = { url: imageUrl }; }
  if (config.method === 'patch' && url.includes('/branches/')) { window.saved = JSON.parse(config.data); Object.assign(branch, window.saved); sessionStorage.setItem(savedKey, JSON.stringify(branch)); data = branch; }
  if (url === '/business/hotel/storefront') data = { property, profile: { tagline: 'Stay by the harbour' }, media: [{ url: imageUrl, isCover: true }] };
  if (url === '/business/hotel/properties') data = [property];
  if (url === '/business/hotel/properties/property-qa') data = { ...property, roomTypes: [] };
  if (url.includes('operations/dashboard')) data = { stats: {}, rooms: [], arrivals: [], departures: [], inHouse: [] };
  if (url === '/business/hotel/bookings') data = [{ id: 'booking-qa', guestName: 'Guest One', bookingNumber: 'HTL-001', grandTotal: 2360, status: 'CONFIRMED', checkIn: '2026-12-10', checkOut: '2026-12-11', createdAt: '2026-12-02T09:00:00Z', roomTypeName: 'Deluxe room' }];
  if (url === '/business/restaurant/dashboard') data = { recentOrders: [{ id: 'order-qa', orderNo: 'CF-001', type: 'Dine-in', itemSummary: 'Cappuccino and toast', amount: 236, status: 'Completed' }], inventoryAlerts: [] };
  if (url.includes('vibe')) data = { overallScore: 4.8, totalReviews: 2, reviews: [{ guestName: 'Guest', comment: 'Lovely place.', rating: 5 }] };
  return { data, status: 200, statusText: 'OK', headers: {}, config };
};
const Component = params.get('view') === 'dashboard' ? category === 'HOTEL' ? HotelDashboard : CafeDashboard : params.get('view') === 'owner' ? OwnerProfile : BusinessProfile;
createRoot(document.getElementById('root')).render(<BrowserRouter><Component /></BrowserRouter>);
