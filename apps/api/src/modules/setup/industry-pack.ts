import type { IndustryPack } from '@prisma/client';

/** Maps the free-text registration category to the industry pack that unlocks its modules. */
export function packForCategory(category: string | null | undefined): IndustryPack {
  const value = (category ?? '').toLowerCase();
  if (/hotel|resort|lodge|homestay|hostel|guest ?house|stay/.test(value)) return 'HOTEL';
  if (/pharma|chemist|medical store|drug/.test(value)) return 'PHARMACY';
  if (/clinic|doctor|hospital|dental|diagnostic/.test(value)) return 'CLINIC';
  if (/cafe|café|coffee|bakery|tea/.test(value)) return 'CAFE';
  if (/restaurant|food|dhaba|kitchen|bar|dine|eatery|qsr|cloud/.test(value)) return 'RESTAURANT';
  return 'RETAIL';
}
