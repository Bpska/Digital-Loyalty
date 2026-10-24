const configuredMarketingSiteUrl = (import.meta.env.VITE_MARKETING_SITE_URL || '').trim().replace(/\/+$/, '');

export const marketingHomeUrl = configuredMarketingSiteUrl || (import.meta.env.DEV ? 'http://localhost:4173' : '/');
