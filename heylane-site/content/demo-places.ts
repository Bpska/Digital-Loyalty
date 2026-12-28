// Per-category content for the customer phone demos (chat and vibes), so a demo shows the place
// type the page is about (reference/qa/phase-3b/FOLLOWUP.md, B). All names and people are samples,
// and the demos label themselves "Illustrative" inside the frame.
// Clinics and pharmacies: availability and opening-hours questions only, no medical content.

import type { CategorySlug } from '@/content/categories';
import type { PhotoKey } from '@/content/images';

export type DemoPlace = {
  name: string;
  /** "Café · Patia" */
  meta: string;
  /** The place type in a sentence: "café" */
  kind: string;
  photo: PhotoKey;
  ask: string;
  reply: string;
  /** The "pass active" line. Omitted where a pass line would suggest a medical benefit. */
  pass?: string;
  /** Lane Vibes: three contacts' lines, then three community lines */
  circle: [string, string, string];
  community: [string, string, string];
};

export const demoPlaces: Record<CategorySlug, DemoPlace> = {
  cafes: {
    name: 'Example Café',
    meta: 'Café · Patia',
    kind: 'café',
    photo: 'cafes',
    ask: 'Hi, any table for two around 8 tonight?',
    reply: 'Yes, we’ll keep the window table for you till 8:15',
    pass: 'Café pass active · 10% off eligible bills',
    circle: ['Quiet before 10, and the filter coffee is the reason I go.', 'Ask for the window table. Quietest spot to work.', 'The member pass paid for itself in a month.'],
    community: ['Good coffee. It gets busy after 6 on weekends.', 'Friendly staff, and the sandwiches are fresh.', 'Plenty of plug points if you’re working.'],
  },
  restaurants: {
    name: 'Example Restaurant',
    meta: 'Restaurant · Saheed Nagar',
    kind: 'restaurant',
    photo: 'restaurants',
    ask: 'Hi, a table for four around 8 tonight?',
    reply: 'Yes, we’ll hold a table for four till 8:15',
    pass: 'Restaurant pass active · 10% off eligible bills',
    circle: ['Go early on Fridays. The back tables are the calmest.', 'Good for a group of four. The thali is plenty.', 'The member pass paid for itself in a month.'],
    community: ['Warm service, and the food comes out together.', 'Gets busy after 8 on weekends.', 'Good for family dinners.'],
  },
  accommodation: {
    name: 'Example Stay',
    meta: 'Homestay · Old Town',
    kind: 'stay',
    photo: 'stays-hotel',
    ask: 'Hi, a room for two this Saturday?',
    reply: 'Yes, a room for two is free this Saturday',
    pass: 'Stay pass active · late checkout for members',
    circle: ['Ask for the top-floor room. Quietest at night.', 'The hosts were easy to reach before we arrived.', 'The late checkout made the trip.'],
    community: ['Clean rooms and a calm street.', 'Check-in was quick and friendly.', 'Walkable to the temple road.'],
  },
  'grocery-kirana': {
    name: 'Example Kirana',
    meta: 'Grocery · Patia',
    kind: 'grocery shop',
    photo: 'grocery-kirana',
    ask: 'Hi, is filter coffee powder in stock today?',
    reply: 'Yes, we have it. We’ll keep a packet aside for you',
    pass: 'Shop pass active · member offers on eligible bills',
    circle: ['Fresh vegetables arrive before 9.', 'They’ll set your order aside if you message ahead.', 'Prices are fair and the counter is quick.'],
    community: ['Well stocked for a small shop.', 'Helpful with finding things.', 'Open late, which helps.'],
  },
  pharmacies: {
    name: 'Example Pharmacy',
    meta: 'Pharmacy · Chandrasekharpur',
    kind: 'pharmacy',
    photo: 'pharmacies',
    ask: 'Hi, are you open till 10 tonight?',
    reply: 'Yes, we’re open till 10 every day',
    circle: ['The team answers quickly when you message.', 'Open late, and never crowded after 8.', 'Easy to find, close to the main road.'],
    community: ['Helpful and polite staff.', 'Short wait at the counter.', 'Good opening hours.'],
  },
  clinics: {
    name: 'Example Clinic',
    meta: 'Clinic · Nayapalli',
    kind: 'clinic',
    photo: 'clinics',
    ask: 'Hi, any appointment slot free after 5 today?',
    reply: 'Yes, we have a slot at 5:30 today',
    circle: ['The front desk is quick to reply.', 'Short wait when you book a slot.', 'Easy parking nearby.'],
    community: ['Polite reception team.', 'Appointments start on time.', 'Clear about opening hours.'],
  },
  salons: {
    name: 'Example Salon',
    meta: 'Unisex salon · Patia',
    kind: 'salon',
    photo: 'salons-unisex',
    ask: 'Hi, any slot after 6 today?',
    reply: 'Yes, we have a 6:30 slot open today',
    pass: 'Salon pass active · priority booking every visit',
    circle: ['Ask for a weekday evening. Never rushed.', 'They remember what you had last time.', 'The member pass paid for itself in a month.'],
    community: ['Clean and friendly.', 'Gets busy on Saturdays, so book ahead.', 'Good for a quick trim.'],
  },
};
