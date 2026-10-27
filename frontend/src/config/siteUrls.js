import { ENV } from '@/core/config/env';

const configuredMarketingSiteUrl = ENV.VITE_MARKETING_SITE_URL;

export const marketingHomeUrl =
  configuredMarketingSiteUrl || (ENV.DEV ? 'http://localhost:4173' : '/');
