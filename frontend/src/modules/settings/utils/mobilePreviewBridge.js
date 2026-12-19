import { formatHoursRangeByMode, normalizeTimeFormat } from './businessHoursTime.js';

export const MOBILE_PREVIEW_CHANNEL = 'heylane.owner-preview';
const unwrap = value => value?.data ?? value;
const clone = value => JSON.parse(JSON.stringify(value));
export function previewBusinessCategory(value = 'HOTEL') {
  if (/SALON|SPA|BEAUTY|BARBER|PARLOUR|WELLNESS/i.test(value)) return 'SALON';
  if (/CAFE|CAFÉ|RESTAURANT|DINING|BAKERY|COFFEE|EATERY|TEA|FOOD/i.test(value)) return 'CAFE';
  return 'HOTEL';
}
export function mobilePreviewPayload({ data, businessId, branchId, vibeData, category }, imageUrl = value => value) {
  const type = previewBusinessCategory(category);
  const policyLabels = type === 'CAFE'
    ? { sectionTitle: 'Café & Dining Policies', cancellationLabel: 'Order Cancellation & Takeaway Policy', secondaryLabel: 'Table Reservation & Seating Policy' }
    : type === 'SALON'
      ? { sectionTitle: 'Salon & Appointment Policies', cancellationLabel: 'Reschedule & Cancellation Policy', secondaryLabel: 'Late Arrival Grace Period' }
      : { sectionTitle: 'Hotel & Stay Policies', cancellationLabel: 'Cancellation & Refund Policy', secondaryLabel: 'ID & Check-in Requirement' };
  const day = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Asia/Kolkata' }).format(new Date());
  const hours = data.openingHours?.[day];
  const openingHoursTimeFormat = normalizeTimeFormat(data.openingHoursTimeFormat || data.timeFormat);
  const address = [data.addressLine1, data.addressLine2, data.city, data.state, data.postalCode].filter(Boolean).join(', ');
  return {
    category: type, businessId: businessId || '', branchId: branchId || '', name: data.name || '', phone: data.phone || '',
    eyebrow: [type, data.city?.toUpperCase()].filter(Boolean).join(' · '),
    profile: {
      businessId: businessId || '', branchId: branchId || '', category: type, address, about: data.description || '', tagline: data.tagline || '',
      logoUrl: data.logoUrl ? imageUrl(data.logoUrl) : null,
      latitude: data.latitude === '' || data.latitude == null ? null : Number(data.latitude), longitude: data.longitude === '' || data.longitude == null ? null : Number(data.longitude),
      heroMedia: (data.coverPhotos || []).filter(Boolean).map(url => ({ url: imageUrl(url), type: 'IMAGE' })),
      highlightImages: (data.highlightPhotos || []).filter(Boolean).map(imageUrl),
      facilities: data.facilities || [],
      facilityIcons: data.facilityIcons || {},
      logoUrl: data.logoUrl ? imageUrl(data.logoUrl) : null,
      website: data.website || '',
      openingHours: formatHoursRangeByMode(hours, openingHoursTimeFormat),
      openingHoursTimeFormat,
      policies: { ...policyLabels, checkInTime: type === 'HOTEL' ? data.checkInTime || '' : '', checkOutTime: type === 'HOTEL' ? data.checkOutTime || '' : '', cancellationPolicy: data.cancellationPolicy || '', idRequirement: data.idRequirement || '', houseRules: data.houseRules || '', customPolicies: data.policies || [] },
      vibe: { ...(vibeData || {}), popularVibeTags: data.tags || [], reviews: vibeData?.reviews || [] },
    },
  };
}

/** Preview submissions stay in memory. Owned reads and price calculations reach the API. */
export function createBusinessPreviewBridge({ getContext, request, imageUrl = value => value, notify = () => {} }) {
  let propertyPromise; let propertyOwner; let sessionOwner; let menuSnapshot; let couponQuote; const messages = []; const reviews = [];
  const profile = () => {
    const payload = mobilePreviewPayload(getContext(), imageUrl);
    if (reviews.length) { payload.profile.vibe.reviews = [...reviews, ...payload.profile.vibe.reviews]; payload.profile.vibe.totalReviews = Number(payload.profile.vibe.totalReviews || 0) + reviews.length; }
    return payload.profile;
  };
  async function property(query = {}) {
    const ctx = getContext();
    if (!ctx.businessId) return { id: 'preview-hotel', roomTypes: [] };
    const owner = `${ctx.businessId}:${ctx.branchId || ''}:${JSON.stringify(query)}`;
    if (propertyOwner !== owner) { propertyPromise = null; propertyOwner = owner; }
    if (!propertyPromise) propertyPromise = (async () => {
      const list = unwrap(await request('/business/hotel/properties'));
      if (!Array.isArray(list)) throw new Error('Unable to load this hotel’s rooms.');
      const selected = ctx.branchId ? list.find(row => row.branchId === ctx.branchId) : list[0];
      if (!selected) return { id: 'preview-hotel', businessId: ctx.businessId, roomTypes: [] };
      let detail;
      try { detail = unwrap(await request(`/public/hotels/properties/${selected.id}/rooms`, { params: query })); }
      catch { detail = unwrap(await request(`/business/hotel/properties/${selected.id}`)); }
      const resolveMedia = rows => (rows || []).filter(row => row.url).map(row => ({ ...row, url: imageUrl(row.url) }));
      return { ...detail, id: selected.id, businessId: ctx.businessId, roomTypes: (detail?.roomTypes || []).map(type => ({
        ...type, basePrice: type.basePrice ?? type.baseRate ?? null,
        ratePlans: (type.ratePlans || []).filter(link => link.ratePlan?.isActive !== false && link.ratePlan?.channelVisibility !== 'WALK_IN'),
        mediaAssets: resolveMedia(type.mediaAssets || type.media || type.rooms?.flatMap(room => room.mediaAssets || []) || []),
        rooms: (type.rooms || []).map(room => ({ ...room, mediaAssets: resolveMedia(room.mediaAssets) })),
      })) };
    })().catch(error => { propertyPromise = null; throw error; });
    return propertyPromise;
  }
  return async message => {
    const method = String(message.method || 'GET').toUpperCase(); const path = message.path;
    if (typeof path !== 'string' || !path.startsWith('/') || path.includes('..') || path.includes('?') || path.includes('#')) throw new Error('Unsupported preview request.');
    const ctx = getContext(); const body = message.data || {}; const category = previewBusinessCategory(ctx.category);
    const assertOwned = (businessId, branchId) => {
      if (businessId !== ctx.businessId || (branchId && branchId !== ctx.branchId)) throw new Error('This request is outside the current business or branch.');
    };
    const owner = `${ctx.businessId}:${ctx.branchId || ''}:${category}`;
    if (sessionOwner !== owner) { messages.length = 0; reviews.length = 0; sessionOwner = owner; menuSnapshot = null; couponQuote = null; }
    if (method === 'GET' && path === '/customer/place-profile') return profile();
    if (category === 'SALON' && method === 'GET' && path === '/customer/salon/services') {
      assertOwned(message.query?.businessId, message.query?.branchId);
      const rows = unwrap(await request(`/customer/salon/services?businessId=${encodeURIComponent(ctx.businessId)}`));
      if (!Array.isArray(rows)) throw new Error('Unable to load services for this salon.');
      return rows.map(service => ({ ...service, media: (service.media || []).map(asset => ({ ...asset, url: imageUrl(asset.url) })) }));
    }
    const menuPath = /^\/customer\/dining\/businesses\/([^/]+)\/menu$/.exec(path);
    if (category === 'CAFE' && method === 'GET' && (menuPath || path === '/customer/dining/resolve')) {
      const query = message.query || {};
      assertOwned(menuPath?.[1] || query.businessId, query.branchId);
      const params = new URLSearchParams();
      if (ctx.branchId) params.set('branchId', ctx.branchId);
      let endpoint = `/customer/dining/businesses/${encodeURIComponent(ctx.businessId)}/menu`;
      if (!menuPath) {
        if (!query.table && !query.tableId) throw new Error('Enter a table number or scan a table QR for this café.');
        endpoint = '/customer/dining/resolve'; params.set('businessId', ctx.businessId);
        if (query.table) params.set('table', String(query.table));
        if (query.tableId) params.set('tableId', String(query.tableId));
      }
      const menu = unwrap(await request(`${endpoint}${params.size ? '?' + params : ''}`));
      menuSnapshot = { ...menu, items: (menu.items || []).map(item => ({ ...item,
        imageUrl: item.imageUrl ? imageUrl(item.imageUrl) : item.imageUrl,
        images: (item.images || []).map(imageUrl), galleryImages: (item.galleryImages || []).map(imageUrl),
      })) };
      return clone(menuSnapshot);
    }
    if (category === 'CAFE' && method === 'GET' && path === '/customer/coupons') {
      assertOwned(message.query?.businessId);
      return unwrap(await request(`/customer/coupons?businessId=${encodeURIComponent(ctx.businessId)}`));
    }
    if (category === 'CAFE' && method === 'POST' && path === '/customer/dining/coupon-quote') {
      assertOwned(body.businessId, body.branchId);
      // This endpoint calculates a price; it never redeems a coupon or creates an order.
      couponQuote = unwrap(await request(path, { method: 'POST', data: body }));
      return couponQuote;
    }
    if (category === 'CAFE' && method === 'POST' && path === '/customer/dining/orders') {
      assertOwned(body.businessId, body.branchId);
      if (!Array.isArray(body.items) || !body.items.length) throw new Error('Select valid items before confirming the order.');
      const subtotal = body.items.reduce((total, line) => {
        const item = menuSnapshot?.items.find(item => item.variantId === line.variantId);
        if (!item || item.isAvailable === false || !Number.isInteger(Number(line.quantity)) || Number(line.quantity) < 1) throw new Error('Select available items from this café menu.');
        return total + Number(item.price) * Number(line.quantity);
      }, 0);
      const grandTotal = body.couponCode && couponQuote?.code === body.couponCode && Number(couponQuote.subtotal) === subtotal ? Number(couponQuote.totalAfterDiscount) : subtotal;
      notify('Preview order completed. No real order was created.');
      return { id: `PREVIEW-${Date.now()}`, orderNumber: `PREVIEW-${Date.now()}`, tableNumber: body.table || '', grandTotal, status: 'PLACED', preview: true };
    }
    if (category !== 'HOTEL' && path.startsWith('/public/hotels')) throw new Error('Hotel actions are outside this business preview.');
    if (method === 'GET' && /^\/public\/hotels\/properties\/[^/]+\/rooms$/.test(path)) {
      const requested = path.split('/')[4]; const owned = await property(message.query || {});
      if (![ctx.businessId, owned.id, 'preview-hotel'].includes(requested)) throw new Error('This room request is outside the current business.');
      return clone(owned);
    }
    if (method === 'GET' && path === '/public/hotels/properties') return [clone(await property())];
    const stayPath = /^\/public\/hotels\/([^/]+)\/(hourly-availability|quotes)$/.exec(path);
    if (stayPath && ((method === 'GET' && stayPath[2] === 'hourly-availability') || (method === 'POST' && stayPath[2] === 'quotes'))) {
      const owned = await property(ctx.branchId ? { branchId: ctx.branchId } : {});
      if (owned.id === 'preview-hotel' || stayPath[1] !== owned.id) throw new Error('This stay request is outside the current business.');
      const roomExists = id => owned.roomTypes.some(room => room.id === id);
      if (method === 'GET') {
        const { roomTypeId, checkIn, roomCount } = message.query || {};
        if (!roomExists(roomTypeId)) throw new Error('This room category is outside the current business.');
        const result = unwrap(await request(`/business/hotel/properties/${encodeURIComponent(owned.id)}/pricing/preview-hourly-availability`, { params: { roomTypeId, checkIn, roomCount } }));
        return { ...result, slots: (result.slots || []).map(({ checkInTime, endsAt }) => ({ checkInTime, endsAt })) };
      }
      if (!Array.isArray(body.rooms) || !body.rooms.length || body.rooms.some(room => !roomExists(room.roomTypeId))) throw new Error('This room category is outside the current business.');
      return unwrap(await request(`/business/hotel/properties/${encodeURIComponent(owned.id)}/pricing/preview-quote`, { method, data: body }));
    }
    if (method === 'POST' && /^\/public\/hotels\/[^/]+\/book$/.test(path)) {
      const owned = await property();
      if (path.split('/')[3] !== owned.id) throw new Error('This booking is outside the current business.');
      const room = owned.roomTypes.find(row => row.id === body.roomTypeId);
      const nights = (Date.parse(body.checkOut) - Date.parse(body.checkIn)) / 86400000;
      if (!room || !body.guestName?.trim() || !body.guestPhone || !Number.isInteger(nights) || nights < 1) throw new Error('Complete valid guest and stay details.');
      notify('Preview booking completed. No real reservation was created.');
      return { bookingNumber: `PREVIEW-${Date.now()}`, status: 'CONFIRMED', guestName: body.guestName, guestPhone: body.guestPhone, checkIn: body.checkIn, checkOut: body.checkOut, nightsCount: nights, roomTypeName: room.name, grandTotal: Number(body._previewTotal ?? body.tariff ?? 0), preview: true };
    }
    if (method === 'POST' && path === '/customer/vibe/reviews') {
      if (body.businessId && body.businessId !== ctx.businessId) throw new Error('This review is outside the current business.');
      const review = { ...body, id: `PREVIEW-REVIEW-${Date.now()}`, guestName: 'Preview guest', createdAt: new Date().toISOString() }; reviews.unshift(review);
      notify('Preview review added. It has not been published.'); return review;
    }
    if (method === 'POST' && path === '/customer/chat/threads') {
      if (body.businessId !== ctx.businessId) throw new Error('This chat is outside the current business.');
      return { thread: { id: 'preview-thread', businessName: ctx.data.name, messages } };
    }
    if (path === '/customer/chat/threads/preview-thread' && method === 'GET') return { thread: { id: 'preview-thread', messages: clone(messages) } };
    if (path === '/customer/chat/threads/preview-thread/messages' && method === 'POST') {
      const item = { id: `PREVIEW-MESSAGE-${Date.now()}`, text: String(body.text || ''), sender: 'CUSTOMER', senderName: 'Preview guest', createdAt: new Date().toISOString() }; messages.push(item); return item;
    }
    if (path === '/customer/chat/threads/preview-thread/seen' && method === 'POST') return { success: true };
    if (path === '/customer/chat/feed' && method === 'GET') return { threads: [], statuses: [], campaigns: [], availableBusinesses: [] };
    throw new Error('This action is not available in the business profile preview.');
  };
}

// Compatibility for the original hotel integration and its regression tests.
export const hotelPreviewPayload = mobilePreviewPayload;
export const createHotelPreviewBridge = createBusinessPreviewBridge;
