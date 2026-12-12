import type { IndustryPack } from '@prisma/client';

/** Returns true only for lodging/stay categories, excluding dining-only Restro Hotel / Restro Café. */
export function isHotelStayCategory(category: string | null | undefined): boolean {
  const value = (category ?? '').trim().toLowerCase();
  if (/restro[_ -]?(caf[eé]|hotel)/.test(value)) return false;
  return /hotel|resort|lodge|homestay|hostel|guest ?house|stay|villa|palace/.test(value);
}

/** Maps the free-text registration category to the industry pack that unlocks its modules. */
export function packForCategory(category: string | null | undefined): IndustryPack {
  const value = (category ?? '').trim().toLowerCase();
  if (/restro[_ -]?caf[eé]/.test(value)) return 'CAFE';
  if (/restro[_ -]?hotel/.test(value)) return 'RESTAURANT';
  if (isHotelStayCategory(value)) return 'HOTEL';
  if (/pharma|chemist|medical store|drug/.test(value)) return 'PHARMACY';
  if (/clinic|doctor|hospital|dental|diagnostic/.test(value)) return 'CLINIC';
  if (/cafe|café|coffee|bakery|tea/.test(value)) return 'CAFE';
  if (/restaurant|food|dhaba|kitchen|bar|dine|eatery|qsr|cloud/.test(value)) return 'RESTAURANT';
  return 'RETAIL';
}
