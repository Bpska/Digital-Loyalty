import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHotelPreviewBridge, hotelPreviewPayload, createBusinessPreviewBridge, mobilePreviewPayload, previewBusinessCategory } from './mobilePreviewBridge.js';

const draft = () => ({ businessId: 'owned-business', branchId: 'owned-branch', data: { name: 'Owned Hotel', city: 'Bhubaneswar', description: 'Unsaved description', tagline: 'Draft tagline', addressLine1: 'Draft road', coverPhotos: ['/uploads/cover.png'], highlightPhotos: ['/uploads/highlight.png'], facilities: ['Wi-Fi'], checkInTime: '13:30', checkOutTime: '11:30', cancellationPolicy: 'Draft cancellation', houseRules: 'Quiet hours', policies: [{ title: 'Draft policy', description: 'Policy body' }], tags: ['Quiet'] }, vibeData: { totalReviews: 2, overallScore: 4.5, reviews: [] } });
function session() {
  let context = draft(); const calls = []; const notifications = [];
  const bridge = createHotelPreviewBridge({ getContext: () => context, notify: text => notifications.push(text), request: async path => {
    calls.push(path);
    if (path === '/business/hotel/properties') return [{ id: 'owned-property', branchId: 'owned-branch' }];
    if (path === '/public/hotels/properties/owned-property/rooms') return { id: 'owned-property', roomTypes: [{ id: 'deluxe', name: 'Deluxe', basePrice: 1200, mediaAssets: [{ url: '/uploads/room.png' }] }] };
    throw Error('Unexpected API request: ' + path);
  } });
  return { bridge, calls, notifications, setContext: value => { context = value; } };
}
test('preview maps the logo separately from the cafe listing photo', () => {
  const input = draft(); input.category = 'CAFE';
  input.data.logoUrl = '/uploads/branches/logo.png';
  input.data.cafePhotoUrl = '/uploads/branches/cafe-photo.jpg';
  const result = mobilePreviewPayload(input, url => 'https://assets.example' + url);
  assert.equal(result.profile.logoUrl, 'https://assets.example/uploads/branches/logo.png');
});

test('uses unsaved photos, highlights, details, policies and facilities in the actual app profile shape', () => {
  const result = hotelPreviewPayload(draft(), url => 'https://assets.example' + url);
  assert.equal(result.profile.about, 'Unsaved description');
  assert.equal(result.profile.heroMedia[0].url, 'https://assets.example/uploads/cover.png');
  assert.equal(result.profile.highlightImages[0], 'https://assets.example/uploads/highlight.png');
  assert.deepEqual(result.profile.facilities, ['Wi-Fi']);
  assert.equal(result.profile.policies.checkInTime, '13:30');
  assert.equal(result.profile.policies.customPolicies[0].title, 'Draft policy');
  assert.equal(result.businessId, 'owned-business');
});
test('removing draft photos never falls back to saved or demo photos', () => {
  const context = draft(); context.data.coverPhotos = []; context.data.highlightPhotos = [];
  const result = hotelPreviewPayload(context);
  assert.deepEqual(result.profile.heroMedia, []); assert.deepEqual(result.profile.highlightImages, []);
});
test('hotel preview does not substitute another branch and forwards the selected stay', async () => {
  let context = draft(); const calls = [];
  const bridge = createBusinessPreviewBridge({ getContext: () => context,
    request: async (path, options) => {
      calls.push({ path, options });
      if (path === '/business/hotel/properties') return [{ id: 'owned-property', branchId: 'owned-branch' }];
      return { id: 'owned-property', roomTypes: [] };
    } });
  const query = { checkIn: '2030-01-01', checkOut: '2030-01-03', adults: 3, roomsCount: 2 };
  await bridge({ method: 'GET', path: '/public/hotels/properties/owned-business/rooms', query });
  assert.deepEqual(calls.find(c => c.path.endsWith('/rooms')).options.params, query);
  context = { ...context, branchId: 'missing-branch' }; calls.length = 0;
  const missing = await bridge({ method: 'GET', path: '/public/hotels/properties/owned-business/rooms', query });
  assert.deepEqual(missing.roomTypes, []);
  assert.equal(calls.some(c => c.path.endsWith('/rooms')), false);
});

test('reads real room data only for the current owned hotel', async () => {
  const { bridge, calls } = session();
  const property = await bridge({ method: 'GET', path: '/public/hotels/properties/owned-business/rooms' });
  assert.equal(property.roomTypes[0].name, 'Deluxe');
  await assert.rejects(() => bridge({ method: 'GET', path: '/public/hotels/properties/foreign/rooms' }), /outside/);
  assert.deepEqual(calls, ['/business/hotel/properties', '/public/hotels/properties/owned-property/rooms']);
});

test('hourly room previews use owned availability and quote endpoints', async () => {
  const calls = [];
  const bridge = createBusinessPreviewBridge({ getContext: draft, request: async (path, options) => {
    calls.push({ path, options });
    if (path === '/business/hotel/properties') return [{ id: 'owned-property', branchId: 'owned-branch' }];
    if (path === '/public/hotels/properties/owned-property/rooms') return { id: 'owned-property', roomTypes: [{ id: 'deluxe' }] };
    if (path.endsWith('/preview-hourly-availability')) return { packHours: 3, slots: [{ checkInTime: '10:00', endsAt: '2030-01-01T07:30:00Z', count: 4 }] };
    if (path.endsWith('/preview-quote')) return { grandTotal: '999.00' };
    throw Error('Unexpected API request: ' + path);
  } });
  const query = { roomTypeId: 'deluxe', checkIn: '2030-01-01', roomCount: 2 };
  const slots = await bridge({ method: 'GET', path: '/public/hotels/owned-property/hourly-availability', query });
  assert.deepEqual(slots.slots, [{ checkInTime: '10:00', endsAt: '2030-01-01T07:30:00Z' }]);
  assert.deepEqual(calls.find(call => call.path.endsWith('/preview-hourly-availability')), { path: '/business/hotel/properties/owned-property/pricing/preview-hourly-availability', options: { params: query } });
  const data = { checkIn: query.checkIn, checkOut: query.checkIn, stayMode: 'HOURLY', packHours: 3, checkInTime: '10:00', rooms: [{ roomTypeId: 'deluxe', count: 2 }] };
  assert.equal((await bridge({ method: 'POST', path: '/public/hotels/owned-property/quotes', data })).grandTotal, '999.00');
  assert.deepEqual(calls.at(-1), { path: '/business/hotel/properties/owned-property/pricing/preview-quote', options: { method: 'POST', data } });
  await assert.rejects(() => bridge({ method: 'GET', path: '/public/hotels/foreign/hourly-availability', query }), /outside/);
  await assert.rejects(() => bridge({ method: 'POST', path: '/public/hotels/owned-property/quotes', data: { ...data, rooms: [{ roomTypeId: 'foreign' }] } }), /outside/);
  await assert.rejects(() => bridge({ method: 'POST', path: '/customer/hotel/holds', data: {} }), /not available/);
});
test('test booking confirms locally without any production POST', async () => {
  const { bridge, calls, notifications } = session();
  const result = await bridge({ method: 'POST', path: '/public/hotels/owned-property/book', data: { guestName: 'Preview guest', guestPhone: '9999999999', checkIn: '2027-01-01', checkOut: '2027-01-03', roomTypeId: 'deluxe', tariff: 2400, _previewTotal: 2520 } });
  assert.equal(result.preview, true); assert.match(result.bookingNumber, /^PREVIEW-/); assert.equal(result.grandTotal, 2520);
  assert.equal(result.nightsCount, 2); assert.ok(notifications[0].includes('No real reservation'));
  assert.deepEqual(calls, ['/business/hotel/properties', '/public/hotels/properties/owned-property/rooms']);
});
test('chat and reviews work in the preview session without reaching the API', async () => {
  const { bridge, calls } = session();
  await bridge({ method: 'POST', path: '/customer/chat/threads', data: { businessId: 'owned-business' } });
  await bridge({ method: 'POST', path: '/customer/chat/threads/preview-thread/messages', data: { text: 'Test message' } });
  const thread = await bridge({ method: 'GET', path: '/customer/chat/threads/preview-thread' });
  assert.equal(thread.thread.messages[0].text, 'Test message');
  await bridge({ method: 'POST', path: '/customer/vibe/reviews', data: { businessId: 'owned-business', rating: 5, comment: 'Preview review' } });
  const profile = await bridge({ method: 'GET', path: '/customer/place-profile' });
  assert.equal(profile.vibe.reviews[0].comment, 'Preview review'); assert.equal(profile.vibe.totalReviews, 3);
  assert.deepEqual(calls, []);
});
test('unapproved operations, traversal and foreign mutations are blocked', async () => {
  const { bridge, calls } = session();
  for (const path of ['/business/hotel/rooms', '/customer/identity', '/public/../business/hotel/rooms']) await assert.rejects(() => bridge({ method: 'POST', path, data: {} }));
  await assert.rejects(() => bridge({ method: 'POST', path: '/customer/chat/threads', data: { businessId: 'foreign' } }), /outside/);
  assert.deepEqual(calls, []);
});
test('switching businesses clears preview-only messages and reviews', async () => {
  const { bridge, setContext } = session();
  await bridge({ method: 'POST', path: '/customer/chat/threads/preview-thread/messages', data: { text: 'Old session' } });
  setContext({ ...draft(), businessId: 'another-business' });
  const result = await bridge({ method: 'GET', path: '/customer/chat/threads/preview-thread' });
  assert.deepEqual(result.thread.messages, []);
});

test('café and salon drafts select their actual mobile category and policy labels', () => {
  for (const [category, type] of [['Café & Restaurant', 'CAFE'], ['Beauty Salon', 'SALON'], ['Wellness Spa', 'SALON']]) {
    const payload = mobilePreviewPayload({ ...draft(), category });
    assert.equal(payload.category, type); assert.equal(payload.profile.category, type);
    assert.equal(payload.profile.policies.checkInTime, '');
    assert.ok(!payload.profile.policies.sectionTitle.includes('Hotel'));
    assert.equal(payload.profile.about, 'Unsaved description');
  }
  assert.equal(previewBusinessCategory('CAFE'), 'CAFE');
});

test('salon preview reads its own live services and resolves photo and video URLs', async () => {
  const calls = [];
  const bridge = createBusinessPreviewBridge({ getContext: () => ({ ...draft(), category: 'SALON' }), imageUrl: url => `https://assets.example${url}`, request: async path => {
    calls.push(path); return [{ id: 'cut', name: 'Signature Cut', durationMinutes: 35, payableAmount: '450', media: [{ url: '/cut.png', kind: 'IMAGE' }, { url: '/cut.mp4', kind: 'VIDEO' }] }];
  } });
  const services = await bridge({ method: 'GET', path: '/customer/salon/services', query: { businessId: 'owned-business' } });
  assert.equal(services[0].durationMinutes, 35); assert.equal(services[0].media[1].url, 'https://assets.example/cut.mp4');
  await assert.rejects(() => bridge({ method: 'GET', path: '/customer/salon/services', query: { businessId: 'foreign' } }), /outside/);
  await assert.rejects(() => bridge({ method: 'GET', path: '/public/hotels/properties/owned-business/rooms' }), /outside/);
  assert.deepEqual(calls, ['/customer/salon/services?businessId=owned-business']);
});

function cafeSession() {
  const calls = []; const notices = []; let context = { ...draft(), category: 'CAFE' };
  const bridge = createBusinessPreviewBridge({ getContext: () => context, imageUrl: url => 'https://assets.example' + url, notify: value => notices.push(value), request: async (path, options) => {
    calls.push({ path, options });
    if (path === '/customer/dining/coupon-quote') return { code: 'SAVE', subtotal: 200, discountAmount: 20, totalAfterDiscount: 180 };
    return { branchId: 'owned-branch', tableId: 'table-1', tableNumber: 'Table 1', items: [{ variantId: 'latte', name: 'Latte', price: 100, isAvailable: true, imageUrl: '/latte.png', galleryImages: ['/details.png'], nutrition: { calories: 120 } }, { variantId: 'sold-out', price: 80, isAvailable: false }] };
  } });
  return { bridge, calls, notices, setContext: value => { context = value; } };
}
test('café preview resolves this branch menu, table, media and nutrition without hotel requests', async () => {
  const { bridge, calls } = cafeSession();
  const menu = await bridge({ method: 'GET', path: '/customer/dining/businesses/owned-business/menu', query: { branchId: 'owned-branch' } });
  assert.equal(menu.items[0].imageUrl, 'https://assets.example/latte.png');
  assert.equal(menu.items[0].galleryImages[0], 'https://assets.example/details.png');
  assert.equal(menu.items[0].nutrition.calories, 120);
  const table = await bridge({ method: 'GET', path: '/customer/dining/resolve', query: { businessId: 'owned-business', branchId: 'owned-branch', table: '1' } });
  assert.equal(table.tableId, 'table-1'); assert.equal(calls.length, 2);
  await assert.rejects(() => bridge({ method: 'GET', path: '/customer/dining/businesses/foreign/menu' }), /outside/);
  await assert.rejects(() => bridge({ method: 'GET', path: '/customer/dining/resolve', query: { businessId: 'owned-business', branchId: 'foreign', table: '1' } }), /outside/);
  assert.equal(calls.length, 2);
});
test('café order uses real saved prices and stays in memory, including read-only coupon quotes', async () => {
  const { bridge, calls, notices } = cafeSession();
  await bridge({ method: 'GET', path: '/customer/dining/businesses/owned-business/menu' });
  const data = { businessId: 'owned-business', branchId: 'owned-branch', table: '1', items: [{ variantId: 'latte', quantity: 2 }] };
  const order = await bridge({ method: 'POST', path: '/customer/dining/orders', data });
  assert.equal(order.preview, true); assert.equal(order.grandTotal, 200); assert.match(order.orderNumber, /^PREVIEW-/);
  await bridge({ method: 'POST', path: '/customer/dining/coupon-quote', data: { ...data, couponCode: 'SAVE' } });
  const discounted = await bridge({ method: 'POST', path: '/customer/dining/orders', data: { ...data, couponCode: 'SAVE' } });
  assert.equal(discounted.grandTotal, 180);
  assert.equal(calls.filter(call => call.options?.method === 'POST').length, 1);
  assert.ok(calls.every(call => call.path !== '/customer/dining/orders')); assert.equal(notices.length, 2);
});
test('café rejects unavailable or foreign menu items and clears cached menu on business changes', async () => {
  const { bridge, setContext } = cafeSession();
  await bridge({ method: 'GET', path: '/customer/dining/businesses/owned-business/menu' });
  for (const variantId of ['sold-out', 'foreign']) await assert.rejects(() => bridge({ method: 'POST', path: '/customer/dining/orders', data: { businessId: 'owned-business', items: [{ variantId, quantity: 1 }] } }), /available/);
  setContext({ ...draft(), category: 'CAFE', businessId: 'another-business' });
  await assert.rejects(() => bridge({ method: 'POST', path: '/customer/dining/orders', data: { businessId: 'another-business', items: [{ variantId: 'latte', quantity: 1 }] } }), /available/);
});
