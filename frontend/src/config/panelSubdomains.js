import { getCategoryLandingRoute } from './sidebarConfig';

function normalizeCategory(category = 'CAFE') {
  return String(category || 'CAFE').trim().toUpperCase();
}

/**
 * Extensible registry mapping business categories to dedicated panel subdomains.
 * Any future vertical (e.g. GYM -> gym.heylane.in, HOSTEL -> hostel.heylane.in)
 * automatically resolves to `<category_slug>.heylane.in` even before being added here.
 */
export const PANEL_SUBDOMAINS = Object.freeze({
  CAFE: { subdomain: 'cafe', landingRoute: '/restaurant/dashboard', label: 'Café' },
  RESTAURANT: { subdomain: 'restaurant', landingRoute: '/restaurant/dashboard', label: 'Restaurant' },
  HOTEL: { subdomain: 'hotel', landingRoute: '/hotel/dashboard', label: 'Hotel & Stay' },
  STAY: { subdomain: 'hotel', landingRoute: '/hotel/dashboard', label: 'Hotel & Stay' },
  SALON: { subdomain: 'salon', landingRoute: '/salon/dashboard', label: 'Salon' },
  PHARMACY: { subdomain: 'pharmacy', landingRoute: '/pharmacy/dashboard', label: 'Pharmacy' },
  KIRANA: { subdomain: 'kirana', landingRoute: '/kirana/dashboard', label: 'Grocery & Kirana' },
  GROCERY: { subdomain: 'kirana', landingRoute: '/kirana/dashboard', label: 'Grocery & Kirana' },
  RETAIL: { subdomain: 'kirana', landingRoute: '/kirana/dashboard', label: 'Grocery & Kirana' },
  GYM: { subdomain: 'gym', landingRoute: '/gym/dashboard', label: 'Gym & Fitness' },
  HOSTEL: { subdomain: 'hostel', landingRoute: '/hostel/dashboard', label: 'Hostel' },
  CUSTOM: { subdomain: 'custom', landingRoute: '/custom/dashboard', label: 'Custom Business' },
});

const RESERVED_SUBDOMAINS = new Set(['www', 'app', 'admin', 'api', 'staging']);

export function getPanelSubdomain(category = 'CAFE') {
  const norm = normalizeCategory(category);
  if (PANEL_SUBDOMAINS[norm]) return PANEL_SUBDOMAINS[norm].subdomain;

  if (norm.includes('HOTEL') || norm.includes('STAY') || norm.includes('RESORT') || norm.includes('GUEST')) {
    return 'hotel';
  }
  if (norm.includes('SALON') || norm.includes('SPA') || norm.includes('BEAUTY') || norm.includes('PARLOUR')) {
    return 'salon';
  }
  if (norm.includes('PHARM') || norm.includes('CHEMIST') || norm.includes('DRUG')) {
    return 'pharmacy';
  }
  if (norm.includes('KIRANA') || norm.includes('GROCERY') || norm.includes('SUPERMARKET') || norm.includes('RETAIL')) {
    return 'kirana';
  }
  if (norm.includes('REST') || norm.includes('DINE') || norm.includes('FNB') || norm.includes('BAR')) {
    return 'restaurant';
  }
  if (norm.includes('CAFE') || norm.includes('COFFEE') || norm.includes('BAKERY')) {
    return 'cafe';
  }

  const slug = norm
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'cafe';
}

export function getCategoryForSubdomain(subdomain) {
  const sub = String(subdomain || '').trim().toLowerCase();
  if (!sub || RESERVED_SUBDOMAINS.has(sub)) return null;
  for (const [category, entry] of Object.entries(PANEL_SUBDOMAINS)) {
    if (entry.subdomain === sub) return category;
  }
  return sub.toUpperCase();
}

export function getSubdomainFromHostname(hostname = typeof window !== 'undefined' ? window.location.hostname : '') {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host || host === 'localhost' || host === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return null;
  }
  if (host.endsWith('.localhost')) {
    const parts = host.split('.');
    return parts.length >= 2 && !RESERVED_SUBDOMAINS.has(parts[0]) ? parts[0] : null;
  }
  if (host.endsWith('.heylane.in') || host.endsWith('.heylane.com')) {
    const parts = host.split('.');
    if (parts.length >= 3 && !RESERVED_SUBDOMAINS.has(parts[0])) {
      return parts[0];
    }
  }
  return null;
}

/**
 * Builds the canonical subdomain URL for a business category when running on
 * `*.heylane.in`, `*.heylane.com`, or `*.localhost`. Returns `null` on plain
 * `localhost` / IP addresses so local development continues to work seamlessly.
 */
export function buildCategoryPanelUrl(category, path = null) {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname.toLowerCase();
  const targetSub = getPanelSubdomain(category);
  const targetPath = path || getCategoryLandingRoute(category);

  if (host.endsWith('.heylane.in') || host === 'heylane.in') {
    const port = window.location.port ? `:${window.location.port}` : '';
    return `${window.location.protocol}//${targetSub}.heylane.in${port}${targetPath}`;
  }
  if (host.endsWith('.heylane.com') || host === 'heylane.com') {
    const port = window.location.port ? `:${window.location.port}` : '';
    return `${window.location.protocol}//${targetSub}.heylane.com${port}${targetPath}`;
  }
  if (host.endsWith('.localhost')) {
    const port = window.location.port ? `:${window.location.port}` : '';
    return `${window.location.protocol}//${targetSub}.localhost${port}${targetPath}`;
  }
  return null;
}

/**
 * Navigates to the category's dedicated subdomain if running on a subdomain-capable
 * host and the current subdomain differs from the target category.
 * Returns `true` if a full-origin redirect was initiated, `false` otherwise.
 */
export function redirectToCategorySubdomainIfNeeded(category, path = null) {
  if (typeof window === 'undefined') return false;
  const targetUrl = buildCategoryPanelUrl(category, path);
  if (!targetUrl) return false;
  const currentSub = getSubdomainFromHostname(window.location.hostname);
  const targetSub = getPanelSubdomain(category);
  if (currentSub === targetSub) return false;
  window.location.assign(targetUrl);
  return true;
}
