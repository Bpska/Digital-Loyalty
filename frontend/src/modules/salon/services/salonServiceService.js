/**
 * Salon Services Catalog Service
 * Manages all salon service items, categories, durations, pricing, and live availability.
 */

const memoryStore = {};
const safeStorage = {
  getItem: (key) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return localStorage.getItem(key);
      }
    } catch {}
    return memoryStore[key] || null;
  },
  setItem: (key, val) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(key, val);
      }
    } catch {}
    memoryStore[key] = String(val);
  }
};

export const SALON_SERVICE_CATEGORIES = [
  'Hair Care & Styling',
  'Beard & Shaving',
  'Facial & Skin Care',
  'Spa & Massage',
  'Nails, Mani & Pedi',
  'Hair Colour & Highlights',
  'Bridal & Grooming'
];

export const SALON_GENDER_TARGETS = ['Unisex', 'Men Only', 'Women Only', 'Kids'];

export const INITIAL_SALON_SERVICES = [];

import { httpClient } from '@/core/api/httpClient';

export async function callSalonApi(endpoint, options = {}) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  try {
    const method = (options.method || 'GET').toLowerCase();
    const config = {
      method,
      url: cleanEndpoint,
      headers: options.headers,
    };
    if (options.body) {
      config.data = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
    }
    const response = await httpClient(config);
    return {
      ok: true,
      status: 200,
      json: async () => response?.data ?? response,
    };
  } catch (err) {
    return null;
  }
}

export const salonServiceService = {
  getServices: () => {
    try {
      const saved = safeStorage.getItem('klyro_salon_services');
      if (saved) return JSON.parse(saved);
    } catch {}
    safeStorage.setItem('klyro_salon_services', JSON.stringify([]));
    return [];
  },

  /**
   * Fetches live salon services from the NestJS Backend API
   * and syncs them into local storage so new services created by the owner
   * are always in sync.
   */
  fetchLiveServices: async () => {
    try {
      const res = await callSalonApi('/business/salon/services');
      if (res) {
        const live = await res.json();
        if (Array.isArray(live)) {
          const oldRaw = safeStorage.getItem('klyro_salon_services');
          const newRaw = JSON.stringify(live);
          if (oldRaw !== newRaw) {
            safeStorage.setItem('klyro_salon_services', newRaw);
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('salon_services_changed'));
            }
          }
          return live;
        }
      }
    } catch (_) {
      // Backend offline fallback
    }
    return salonServiceService.getServices();
  },

  clearAllServices: async () => {
    safeStorage.setItem('klyro_salon_services', JSON.stringify([]));
    try {
      await callSalonApi('/business/salon/services/all', {
        method: 'DELETE',
      });
    } catch (_) {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_services_changed'));
    }
    return true;
  },

  getServiceById: (id) => {
    const list = salonServiceService.getServices();
    return list.find((s) => s.id === id) || null;
  },

  addService: async (data) => {
    const list = salonServiceService.getServices();
    const cleanPayload = {
      businessId: 'b0000000-0000-4000-8000-000000000099',
      name: (data.name || '').trim(),
      category: data.category || 'Hair Care & Styling',
      gender: data.gender || 'Unisex',
      durationMinutes: parseInt(data.durationMinutes, 10) || 30,
      price: parseFloat(data.price) || 0,
      offerPrice: data.offerPrice ? parseFloat(data.offerPrice) : null,
      description: (data.description || '').trim(),
      status: data.status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE',
      includedItems: Array.isArray(data.includedItems) ? data.includedItems.filter(Boolean) : [],
      popularityBadge: data.popularityBadge || null,
    };

    let serverService = null;
    try {
      const res = await callSalonApi('/business/salon/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanPayload),
      });
      if (res) {
        serverService = await res.json();
      }
    } catch (_) {}

    const newService = serverService && serverService.id
      ? serverService
      : {
          ...cleanPayload,
          id: `srv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          createdAt: new Date().toISOString(),
        };

    const updated = [newService, ...list.filter((s) => s.id !== newService.id)];
    safeStorage.setItem('klyro_salon_services', JSON.stringify(updated));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_services_changed'));
    }

    return newService;
  },

  updateService: (id, payload) => {
    const list = salonServiceService.getServices();
    const index = list.findIndex((s) => s.id === id);
    if (index === -1) throw new Error('Salon service not found.');

    const current = list[index];
    const updatedService = {
      ...current,
      ...payload,
      id: current.id,
      name: payload.name !== undefined ? payload.name.trim() : current.name,
      price: payload.price !== undefined ? parseFloat(payload.price) || 0 : current.price,
      offerPrice: payload.offerPrice !== undefined ? (payload.offerPrice ? parseFloat(payload.offerPrice) : null) : current.offerPrice,
      durationMinutes: payload.durationMinutes !== undefined ? parseInt(payload.durationMinutes, 10) || current.durationMinutes : current.durationMinutes,
      updatedAt: new Date().toISOString()
    };

    list[index] = updatedService;
    safeStorage.setItem('klyro_salon_services', JSON.stringify(list));

    // Patch to live backend asynchronously
    (async () => {
      try {
        await callSalonApi(`/business/salon/services/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch (_) {}
    })();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_services_changed'));
    }

    return updatedService;
  },

  toggleAvailability: (id) => {
    const list = salonServiceService.getServices();
    const service = list.find((s) => s.id === id);
    if (!service) throw new Error('Service not found.');

    const nextStatus = service.status === 'AVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE';

    // Patch toggle endpoint on live backend
    (async () => {
      try {
        await callSalonApi(`/business/salon/services/${id}/toggle`, {
          method: 'PATCH',
        });
      } catch (_) {}
    })();

    return salonServiceService.updateService(id, { status: nextStatus });
  },

  deleteService: (id) => {
    const list = salonServiceService.getServices();
    const filtered = list.filter((s) => s.id !== id);
    safeStorage.setItem('klyro_salon_services', JSON.stringify(filtered));

    (async () => {
      try {
        await callSalonApi(`/business/salon/services/${id}`, {
          method: 'DELETE',
        });
      } catch (_) {}
    })();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_services_changed'));
    }

    return true;
  },

  getSummary: () => {
    const services = salonServiceService.getServices();
    const totalServices = services.length;
    const availableServices = services.filter((s) => s.status === 'AVAILABLE').length;
    const unavailableServices = totalServices - availableServices;

    const totalPrice = services.reduce((sum, s) => sum + (Number(s.offerPrice || s.price) || 0), 0);
    const averagePrice = totalServices > 0 ? Math.round(totalPrice / totalServices) : 0;

    return {
      totalServices,
      availableServices,
      unavailableServices,
      averagePrice
    };
  }
};

