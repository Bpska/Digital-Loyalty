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


export const servicePayablePrice = (service) => Number(service?.payableAmount ?? service?.price ?? 0);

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
  fetchCustomerServices: async (businessId) => {
    const response = await httpClient.get('/customer/salon/services', { params: { businessId } });
    return response?.data ?? response;
  },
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

  getServiceById: (id) => {
    const list = salonServiceService.getServices();
    return list.find((s) => s.id === id) || null;
  },

  uploadMedia: async (file) => {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Unable to read this file.'));
      reader.readAsDataURL(file);
    });
    const response = await httpClient.post('/business/salon/services/media/upload', { dataUrl, fileName: file.name }, { timeout: 120000 });
    return response?.data ?? response;
  },

  addService: async (data) => {
    const response = await httpClient.post('/business/salon/services', data);
    const saved = response?.data ?? response;
    if (!saved?.id) throw new Error('The server did not confirm the service save.');
    salonServiceService.cacheSaved(saved);
    return saved;
  },

  replaceCache: (rows) => {
    safeStorage.setItem('klyro_salon_services', JSON.stringify(rows));
  },

  cacheSaved: (saved) => {
    const list = salonServiceService.getServices();
    safeStorage.setItem('klyro_salon_services', JSON.stringify([saved, ...list.filter(s => s.id !== saved.id)]));
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('salon_services_changed'));
  },

  updateService: async (id, payload) => {
    const response = await httpClient.patch(`/business/salon/services/${encodeURIComponent(id)}`, payload);
    const saved = response?.data ?? response;
    if (!saved?.id) throw new Error('The server did not confirm the service update.');
    salonServiceService.cacheSaved(saved);
    return saved;
  },

  toggleAvailability: async (id) => {
    const response = await httpClient.patch(`/business/salon/services/${encodeURIComponent(id)}/toggle`);
    const saved = response?.data ?? response;
    if (!saved?.id) throw new Error('The server did not confirm availability.');
    salonServiceService.cacheSaved(saved);
    return saved;
  },

  deleteService: async (id) => {
    await httpClient.delete(`/business/salon/services/${encodeURIComponent(id)}`);
    safeStorage.setItem('klyro_salon_services', JSON.stringify(salonServiceService.getServices().filter(s => s.id !== id)));
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('salon_services_changed'));
    return true;
  },

  getSummary: () => {
    const services = salonServiceService.getServices();
    const totalServices = services.length;
    const availableServices = services.filter((s) => s.status === 'AVAILABLE').length;
    const unavailableServices = totalServices - availableServices;

    const totalPrice = services.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
    const averagePrice = totalServices > 0 ? Math.round(totalPrice / totalServices) : 0;

    return {
      totalServices,
      availableServices,
      unavailableServices,
      averagePrice
    };
  }
};

