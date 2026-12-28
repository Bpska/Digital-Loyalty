// The page registry (docs/09-PAGE-RECIPES.md → Registering a page). One line per page: the route
// without slashes → its content file. app/[...slug]/page.tsx (customer) and
// app/business/[...slug]/page.tsx (business) build every entry as a static page.
//
// Routes are the same on the live sites: heylane.in/<route>/ and business.heylane.in/<route>/.
// In the preview build, business routes sit under /business/ (lib/site.ts → siteHref).

import type { Audience } from '@/lib/site';
import about from './about';
import bhubaneswar from './bhubaneswar';
import bookDemo from './book-demo';
import businessPrivacy from './business-privacy';
import businessTerms from './business-terms';
import discover from './discover';
import discoverAccommodation from './discover-accommodation';
import discoverCafes from './discover-cafes';
import discoverClinics from './discover-clinics';
import discoverGroceryKirana from './discover-grocery-kirana';
import discoverPharmacies from './discover-pharmacies';
import discoverRestaurants from './discover-restaurants';
import discoverSalons from './discover-salons';
import getApp from './get-app';
import getStarted from './get-started';
import heylaneChat from './heylane-chat';
import industries from './industries';
import industriesAccommodation from './industries-accommodation';
import industriesCafes from './industries-cafes';
import industriesClinics from './industries-clinics';
import industriesGroceryKirana from './industries-grocery-kirana';
import industriesPharmacies from './industries-pharmacies';
import industriesRestaurants from './industries-restaurants';
import industriesSalons from './industries-salons';
import laneMaps from './lane-maps';
import laneVibes from './lane-vibes';
import locationsBhubaneswar from './locations-bhubaneswar';
import loyalty from './loyalty';
import partnersRiders from './partners-riders';
import platform from './platform';
import pricing from './pricing';
import privacy from './privacy';
import rewards from './rewards';
import rides from './rides';
import safety from './safety';
import solutionsInventoryManagement from './solutions-inventory-management';
import solutionsPosBilling from './solutions-pos-billing';
import terms from './terms';
import type { PageContent } from './types';

export const pages: Record<Audience, Record<string, PageContent>> = {
  customer: {
    discover,
    'discover/cafes': discoverCafes,
    'discover/restaurants': discoverRestaurants,
    'discover/accommodation': discoverAccommodation,
    'discover/grocery-kirana': discoverGroceryKirana,
    'discover/pharmacies': discoverPharmacies,
    'discover/clinics': discoverClinics,
    'discover/salons': discoverSalons,
    'lane-vibes': laneVibes,
    'lane-maps': laneMaps,
    rewards,
    rides,
    safety,
    'get-app': getApp,
    bhubaneswar,
    privacy,
    terms,
  },
  business: {
    industries,
    'industries/cafes': industriesCafes,
    'industries/restaurants': industriesRestaurants,
    'industries/accommodation': industriesAccommodation,
    'industries/grocery-kirana': industriesGroceryKirana,
    'industries/pharmacies': industriesPharmacies,
    'industries/clinics': industriesClinics,
    'industries/salons': industriesSalons,
    platform,
    loyalty,
    pricing,
    'heylane-chat': heylaneChat,
    'solutions/pos-billing': solutionsPosBilling,
    'solutions/inventory-management': solutionsInventoryManagement,
    'partners/riders': partnersRiders,
    'locations/bhubaneswar': locationsBhubaneswar,
    'book-demo': bookDemo,
    'get-started': getStarted,
    about,
    privacy: businessPrivacy,
    terms: businessTerms,
  },
};

export function pageRoutes(audience: Audience): string[][] {
  return Object.keys(pages[audience]).map((r) => r.split('/'));
}

export function getPage(audience: Audience, slug: string[]): PageContent | undefined {
  return pages[audience][slug.join('/')];
}
