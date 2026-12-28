export type Audience = 'customer' | 'business';
export type SiteMode = Audience | 'preview';

function readMode(): SiteMode {
  const v = process.env.NEXT_PUBLIC_SITE_AUDIENCE;
  return v === 'customer' || v === 'business' ? v : 'preview';
}

/** Which site this build is for. `preview` builds both, with business pages under /business. */
export const siteMode: SiteMode = readMode();
export const isPreview = siteMode === 'preview';
/** The audience whose home is `/` in this build (preview: customer) */
export const rootAudience: Audience = siteMode === 'business' ? 'business' : 'customer';

/**
 * The one place the production domains are written. Canonicals, sitemaps, robots, JSON-LD, OG images and the links
 * between the two sites all read from here (heylane.com is not ours; the live domain is heylane.in).
 */
export const domains = {
  customer: 'https://heylane.in',
  business: 'https://business.heylane.in',
} as const;

/** Bare host names, for places that show a domain as text (the OG image) */
export const hosts = { customer: new URL(domains.customer).host, business: new URL(domains.business).host } as const;

/** The business dashboard: a separate app, not built here. Linked as "Log in" from the business site. */
export const appLoginUrl = 'https://app.heylane.in';
export const appPublicUrl = (process.env.NEXT_PUBLIC_APP_URL ?? '').replace(/\/+$/, '');

const PRIVATE_APP_HOST = /^(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i;

/**
 * Resolves the Business Panel web origin (`http://localhost:3000` in local/LAN dev,
 * `NEXT_PUBLIC_APP_URL` if configured, or `https://app.heylane.in` in production).
 */
export function resolveAppBase(): string {
  if (appPublicUrl) return appPublicUrl;
  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    if (PRIVATE_APP_HOST.test(hostname)) {
      return `${protocol}//${hostname}:3000`;
    }
  }
  return appLoginUrl;
}

/**
 * Builds the direct redirect URL into the Business Panel registration flow
 * (`/register-business`) carrying the chosen plan identifiers.
 */
export function buildBusinessRegisterUrl(
  appBase: string,
  plan?: { apiId?: string; id?: string; code?: string; name?: string } | null,
): string {
  const base = (appBase || appLoginUrl).replace(/\/+$/, '');
  const params = new URLSearchParams();
  if (plan?.apiId) params.set('planId', plan.apiId);
  const codeOrId = plan?.code || plan?.id;
  if (codeOrId) params.set('plan', codeOrId);
  if (plan?.name) params.set('planName', plan.name);
  const qs = params.toString();
  return `${base}/register-business${qs ? `?${qs}` : ''}`;
}

/** Origin of this build's own site (metadataBase, sitemap, robots) */
export const siteUrl: string = domains[rootAudience];
export const earlyAccessEndpoint = process.env.NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT ?? '';
export const demoEndpoint = process.env.NEXT_PUBLIC_DEMO_ENDPOINT ?? '';
export const publicApiUrl = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
// TODO(owner): app-store links are not decided (01-PRODUCT.md → Contacts and legal)
export const appStoreUrl = process.env.NEXT_PUBLIC_APP_STORE_URL ?? '';
export const playStoreUrl = process.env.NEXT_PUBLIC_PLAY_STORE_URL ?? '';

/**
 * Search indexing is off until the owner approves the production launch (reference/sitemap.csv →
 * "Index only after production launch approval"). Set NEXT_PUBLIC_INDEXING=on in the production build
 * to open robots.txt and drop the site-wide noindex; pages the sitemap marks `noindex` stay noindex.
 */
export const indexingOn = process.env.NEXT_PUBLIC_INDEXING === 'on';

/** Absolute canonical URL of a page ("/pricing/" or "pricing") on its own site */
export function canonicalUrl(audience: Audience, route = ''): string {
  const clean = route.replace(/^\/+|\/+$/g, '');
  return `${domains[audience]}/${clean ? `${clean}/` : ''}`;
}

/**
 * Link to a page on one of the two sites.
 * - In preview, business pages live under `/business` on the same origin.
 * - In a production build, links to the other site go to its own domain.
 * `path` is a route ("/pricing/") or a home-page anchor ("#plans").
 */
export function siteHref(audience: Audience, path = '/'): string {
  // Absolute links (the dashboard login) are used as written
  if (/^https?:\/\//.test(path)) return path;
  const route = path.startsWith('#') ? `/${path}` : path.startsWith('/') ? path : `/${path}`;
  if (siteMode === 'preview') {
    return audience === 'business' ? `/business${route}` : route;
  }
  if (siteMode === audience) return route;
  return `${domains[audience]}${route}`;
}
