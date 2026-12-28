import type { Audience } from '@/lib/site';
import type { PageMeta } from './types';

/** Homepage titles and descriptions (reference/sitemap.csv). Both homes follow "Index only after production launch approval". */
export const homeMeta: Record<Audience, PageMeta> = {
  customer: {
    title: 'HeyLane | Your neighbourhood. All connected.',
    description: 'Discover local businesses, earn eligible rewards and enjoy membership benefits with HeyLane. Launching in Bhubaneswar, Odisha.',
  },
  business: {
    title: 'HeyLane Business | Run your business. Build the next visit.',
    description: 'Billing, inventory, industry tools, Lane Maps and customer loyalty for local businesses in Bhubaneswar, Odisha.',
  },
};
