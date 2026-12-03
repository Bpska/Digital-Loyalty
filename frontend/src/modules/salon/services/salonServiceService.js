/**
 * Salon Services Catalog Service
 * Manages all salon service items, categories, durations, pricing, and live availability.
 */

import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/store/authStore';

const LEGACY_KEY = 'klyro_salon_services';
const LEGACY_BUSINESS_ID = 'b0000000-0000-4000-8000-000000000099';
const catalogueState = new Map();
const memoryStore = new Map();

function readList(key) {
  try {
    const stored = memoryStore.get(key) ?? window.localStorage.getItem(key);
    const list = JSON.parse(stored ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveList(key, values) {
  const json = JSON.stringify(values);
  try {
    window.localStorage.setItem(key, json);
    memoryStore.delete(key);
  } catch {
    memoryStore.set(key, json);
  }
}

function currentCatalogue() {
  const businessId = useAuthStore.getState().user?.businessId;
  if (!businessId) return null;
  if (!catalogueState.has(businessId)) {
    catalogueState.set(businessId, {
      businessId,
      key: `${LEGACY_KEY}:${businessId}`,
      revision: 0,
      writes: 0,
    });
  }
  return catalogueState.get(businessId);
}

function readCatalogue(catalogue) {
  return catalogue ? readList(catalogue.key).filter((service) => service?.businessId === catalogue.businessId) : [];
}

function publishCatalogue(catalogue, values) {
  saveList(catalogue.key, values);
  if (catalogue === currentCatalogue() && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('salon_services_changed'));
  }
}

async function writeCatalogue(operation) {
  const catalogue = currentCatalogue();
  if (!catalogue) throw new Error('Sign in to a business to manage its services.');
  catalogue.writes += 1;
  catalogue.revision += 1;
  try {
    return await operation(catalogue);
  } finally {
    catalogue.revision += 1;
    catalogue.writes -= 1;
  }
}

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

export const salonServiceService = {
  getServices: () => readCatalogue(currentCatalogue()),

  fetchLiveServices: async ({ reportError = false } = {}) => {
    const catalogue = currentCatalogue();
    if (!catalogue || catalogue.writes) return readCatalogue(catalogue);
    const revision = ++catalogue.revision;
    try {
      const response = await httpClient.get('/business/salon/services', {
        params: { businessId: catalogue.businessId },
      });
      const live = response?.data ?? response;
      if (!Array.isArray(live) || live.some((service) => service?.businessId !== catalogue.businessId)) {
        throw new Error('The API returned an invalid service list for this business.');
      }
      if (catalogue.revision === revision) {
        if (JSON.stringify(readCatalogue(catalogue)) !== JSON.stringify(live)) {
          publishCatalogue(catalogue, live);
        }
      }
      return readCatalogue(catalogue);
    } catch (error) {
      if (reportError && catalogue.revision === revision) throw error;
      return readCatalogue(catalogue);
    }
  },

  clearAllServices: () => writeCatalogue(async (catalogue) => {
    await httpClient.delete('/business/salon/services/all', {
      params: { businessId: catalogue.businessId },
    });
    publishCatalogue(catalogue, []);
  }),

  getServiceById: (id) => salonServiceService.getServices().find((service) => service.id === id) || null,

  addService: (data, { recoveryId } = {}) => writeCatalogue(async (catalogue) => {
    const payload = {
      businessId: catalogue.businessId,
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
      imageDataUrl: data.imageDataUrl,
    };

    const response = await httpClient.post('/business/salon/services', payload, {
      headers: recoveryId ? { 'Idempotency-Key': `salon-recovery-${recoveryId}` } : {},
    });
    const service = response?.data ?? response;
    if (!service?.id || service.businessId !== catalogue.businessId) {
      throw new Error('The API did not confirm the service was saved for this business.');
    }
    if (recoveryId) {
      const key = `${catalogue.key}:recovered`;
      saveList(key, [...new Set([...readList(key), recoveryId])]);
    }
    publishCatalogue(catalogue, [service, ...readCatalogue(catalogue).filter((item) => item.id !== service.id)]);
    return service;
  }),

  getRecoverableDrafts: () => {
    const catalogue = currentCatalogue();
    if (!catalogue) return [];
    const recovered = new Set(readList(`${catalogue.key}:recovered`));
    return readList(LEGACY_KEY).filter((draft) =>
      /^srv-\d{13}-\d{1,3}$/.test(draft?.id) &&
      (draft.businessId === LEGACY_BUSINESS_ID || draft.businessId === catalogue.businessId) &&
      typeof draft.name === 'string' && draft.name.trim() &&
      Number.isFinite(Number(draft.price)) && Number(draft.price) >= 0 &&
      !recovered.has(draft.id),
    );
  },

  updateService: (id, payload) => writeCatalogue(async (catalogue) => {
    const response = await httpClient.patch(`/business/salon/services/${id}`, payload, {
      params: { businessId: catalogue.businessId },
    });
    const service = response?.data ?? response;
    if (!service?.id || service.businessId !== catalogue.businessId) throw new Error('Salon service not found.');
    const services = readCatalogue(catalogue);
    publishCatalogue(catalogue, services.some((item) => item.id === id)
      ? services.map((item) => item.id === id ? service : item)
      : [service, ...services]);
    return service;
  }),

  toggleAvailability: (service) => salonServiceService.updateService(service.id, {
    status: service.status === 'AVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE',
  }),

  deleteService: (id) => writeCatalogue(async (catalogue) => {
    await httpClient.delete(`/business/salon/services/${id}`, {
      params: { businessId: catalogue.businessId },
    });
    publishCatalogue(catalogue, readCatalogue(catalogue).filter((item) => item.id !== id));
  }),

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

