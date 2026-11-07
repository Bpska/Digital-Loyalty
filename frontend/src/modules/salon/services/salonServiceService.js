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

export const INITIAL_SALON_SERVICES = [
  {
    id: 'srv-101',
    name: 'Signature Haircut & Beard Grooming',
    category: 'Beard & Shaving',
    gender: 'Men Only',
    durationMinutes: 45,
    price: 499,
    offerPrice: 399,
    description: 'Precision haircut with head wash, hot towel beard trimming, and styling with premium matte paste.',
    status: 'AVAILABLE', // AVAILABLE | UNAVAILABLE
    includedItems: ['Haircut & Head Wash', 'Beard Trimming & Line Up', 'Hot Towel Finish', 'Styling Matte Wax'],
    recommendedStaffRole: 'Senior Hair Stylist',
    popularityBadge: 'Best Seller',
    createdAt: '2026-11-01T10:00:00.000Z'
  },
  {
    id: 'srv-102',
    name: 'Keratin Smooth Hair Spa & Conditioning',
    category: 'Hair Care & Styling',
    gender: 'Unisex',
    durationMinutes: 60,
    price: 1299,
    offerPrice: 999,
    description: 'Deep nourishing keratin infusion treatment to eliminate frizz, restore moisture, and add natural shine.',
    status: 'AVAILABLE',
    includedItems: ['Deep Clarifying Wash', 'Keratin Intensive Cream', 'Steam Infusion 15m', 'Blow Dry & Serum'],
    recommendedStaffRole: 'Hairdresser & Barber',
    popularityBadge: 'Trending',
    createdAt: '2026-11-01T10:30:00.000Z'
  },
  {
    id: 'srv-103',
    name: 'Hydra Glow Anti-Tan Facial Treatment',
    category: 'Facial & Skin Care',
    gender: 'Unisex',
    durationMinutes: 50,
    price: 1499,
    offerPrice: 1199,
    description: 'Multi-step skin clarifying treatment with suction extraction, fruit peel mask, and cold ultrasonic glow therapy.',
    status: 'AVAILABLE',
    includedItems: ['Enzyme Cleansing', 'Hydra Suction Extractions', 'Anti-Tan Mask', 'Cold Ultrasonic Firming'],
    recommendedStaffRole: 'Facial & Skin Care Specialist',
    popularityBadge: 'Popular',
    createdAt: '2026-11-02T11:00:00.000Z'
  },
  {
    id: 'srv-104',
    name: 'Aromatherapy Back & Shoulder Relief Spa',
    category: 'Spa & Massage',
    gender: 'Unisex',
    durationMinutes: 30,
    price: 650,
    offerPrice: 499,
    description: 'Targeted therapeutic muscle relaxation massage using organic essential oils and warm herbal press.',
    status: 'AVAILABLE',
    includedItems: ['Warm Eucalyptus Oil', 'Acupressure Back Rub', 'Hot Compress Towels'],
    recommendedStaffRole: 'Spa & Massage Therapist',
    popularityBadge: 'Relaxing',
    createdAt: '2026-11-02T12:00:00.000Z'
  },
  {
    id: 'srv-105',
    name: 'Luxury Spa Pedicure with Paraffin Dip',
    category: 'Nails, Mani & Pedi',
    gender: 'Unisex',
    durationMinutes: 45,
    price: 750,
    offerPrice: 599,
    description: 'Revitalizing foot soak with sea salt scrub, cuticle care, heel callosity buffing, and nourishing paraffin wax.',
    status: 'AVAILABLE',
    includedItems: ['Dead Sea Salt Soak', 'Walnut Scrub & Scrubbing', 'Paraffin Heel Wrap', 'Hydrating Foot Butter'],
    recommendedStaffRole: 'Nail & Lash Artist',
    popularityBadge: null,
    createdAt: '2026-11-03T10:00:00.000Z'
  },
  {
    id: 'srv-106',
    name: 'Global Highlights & Balayage Styling',
    category: 'Hair Colour & Highlights',
    gender: 'Women Only',
    durationMinutes: 90,
    price: 2999,
    offerPrice: 2499,
    description: 'Custom sun-kissed balayage or streak highlights with ammonia-free lightener, gloss toner, and color protection mask.',
    status: 'AVAILABLE',
    includedItems: ['Pre-color Consultation', 'Sectioning & Lightening', 'Color Tone Neutralizer', 'Bond Repair Mask'],
    recommendedStaffRole: 'Senior Hair Stylist',
    popularityBadge: 'Premium',
    createdAt: '2026-11-03T15:00:00.000Z'
  },
  {
    id: 'srv-107',
    name: 'Royal Bridal Glow & Party Makeup Package',
    category: 'Bridal & Grooming',
    gender: 'Women Only',
    durationMinutes: 120,
    price: 4999,
    offerPrice: 4299,
    description: 'High-definition bridal makeup with silicone base, mink lashes, intricate hair updos, saree/lehenga draping, and setting mist.',
    status: 'UNAVAILABLE', // Set to unavailable as an example so owner can test toggle
    includedItems: ['HD Waterproof Makeup', 'Hair Updo & Floral Setting', 'Mink Lashes', 'Dupatta / Saree Draping'],
    recommendedStaffRole: 'Makeup Artist',
    popularityBadge: 'Bridal Special',
    createdAt: '2026-11-04T09:00:00.000Z'
  }
];

export const salonServiceService = {
  getServices: () => {
    try {
      const saved = safeStorage.getItem('klyro_salon_services');
      if (saved) return JSON.parse(saved);
    } catch {}
    safeStorage.setItem('klyro_salon_services', JSON.stringify(INITIAL_SALON_SERVICES));
    return INITIAL_SALON_SERVICES;
  },

  getServiceById: (id) => {
    const list = salonServiceService.getServices();
    return list.find((s) => s.id === id) || null;
  },

  addService: (data) => {
    const list = salonServiceService.getServices();
    const newService = {
      id: `srv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: (data.name || '').trim(),
      category: data.category || 'Hair Care & Styling',
      gender: data.gender || 'Unisex',
      durationMinutes: parseInt(data.durationMinutes, 10) || 30,
      price: parseFloat(data.price) || 0,
      offerPrice: data.offerPrice ? parseFloat(data.offerPrice) : null,
      description: (data.description || '').trim(),
      status: data.status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE',
      includedItems: Array.isArray(data.includedItems) ? data.includedItems.filter(Boolean) : [],
      recommendedStaffRole: data.recommendedStaffRole || 'Senior Hair Stylist',
      popularityBadge: data.popularityBadge || null,
      createdAt: new Date().toISOString()
    };

    const updated = [newService, ...list];
    safeStorage.setItem('klyro_salon_services', JSON.stringify(updated));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_services_changed'));
      window.dispatchEvent(new Event('storage'));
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

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_services_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return updatedService;
  },

  toggleAvailability: (id) => {
    const list = salonServiceService.getServices();
    const service = list.find((s) => s.id === id);
    if (!service) throw new Error('Service not found.');

    const nextStatus = service.status === 'AVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE';
    return salonServiceService.updateService(id, { status: nextStatus });
  },

  deleteService: (id) => {
    const list = salonServiceService.getServices();
    const filtered = list.filter((s) => s.id !== id);
    safeStorage.setItem('klyro_salon_services', JSON.stringify(filtered));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_services_changed'));
      window.dispatchEvent(new Event('storage'));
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
