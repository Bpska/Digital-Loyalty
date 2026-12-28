// Photo slots (docs/08-DIRECTION-V2.md → Photos). The owner's photos live in public/images/raw/;
// `node scripts/grade-photos.mjs` grades them (slight warm tone, fine grain) and exports AVIF and
// WebP at 640, 1280 and 1536 px (the sources are 1536 wide, so nothing is upscaled to 1920) into
// public/images/photos/. Components render them with <Photo> (components/ui/Photo.tsx).

export type PhotoKey =
  | 'cafes'
  | 'cafes-alt'
  | 'restaurants'
  | 'stays-hotel'
  | 'grocery-kirana'
  | 'pharmacies'
  | 'clinics'
  | 'salons-unisex'
  | 'salons-men';

/** Sources are 1536 × 1024 (3:2) */
export const PHOTO_SIZE = { width: 1536, height: 1024 } as const;
export const PHOTO_WIDTHS = [640, 1280, 1536] as const;

/** The fallback <img> source (WebP, 1280) */
export function photoSrc(key: PhotoKey, w: (typeof PHOTO_WIDTHS)[number] = 1280) {
  return `/images/photos/${key}-${w}.webp`;
}

export function photoSrcSet(key: PhotoKey, format: 'avif' | 'webp') {
  return PHOTO_WIDTHS.map((w) => `/images/photos/${key}-${w}.${format} ${w}w`).join(', ');
}

/**
 * Business industry photos. The category photos stand in until the owner adds
 * `public/images/raw/<slug>-owner.png` (08 → Photos). Salons use the men's salon here, so the
 * two sites show men's and unisex between them.
 * TODO(owner): owner-at-work photos (*-owner.png) for the industry tabs, if wanted
 */
const INDUSTRY_PHOTO: Record<string, PhotoKey> = {
  cafes: 'cafes',
  restaurants: 'restaurants',
  accommodation: 'stays-hotel',
  'grocery-kirana': 'grocery-kirana',
  pharmacies: 'pharmacies',
  clinics: 'clinics',
  salons: 'salons-men',
};

export function industryPhoto(slug: string): PhotoKey {
  return INDUSTRY_PHOTO[slug] ?? 'cafes';
}

/**
 * How each industry photo is framed beside its product UI card (phase 2.7, fix 2). From 960px the
 * photo fills the left 66% of the frame and the card sits on the right, so the card never lies over
 * a face. `objectPosition` keeps the faces inside the crop: on desktop the crop is a horizontal
 * band (y matters), on mobile the 4:3 box trims the sides (x matters). Checked on all seven tabs
 * at 1440 and 390 (reference/qa/phase-2.7/).
 */
export const INDUSTRY_FRAME: Record<string, { objectPosition: string }> = {
  cafes: { objectPosition: '50% 30%' },
  restaurants: { objectPosition: '60% 38%' },
  accommodation: { objectPosition: '50% 55%' },
  'grocery-kirana': { objectPosition: '55% 35%' },
  pharmacies: { objectPosition: '50% 35%' },
  clinics: { objectPosition: '55% 40%' },
  salons: { objectPosition: '30% 40%' },
};

export function industryFrame(slug: string) {
  return INDUSTRY_FRAME[slug] ?? { objectPosition: '50% 40%' };
}

/**
 * Customer-side category photos (hub cards, category pages). Salons use the unisex photo here and
 * the men's one on the business site, so the two sites show men's and unisex between them.
 */
const CATEGORY_PHOTO: Record<string, PhotoKey> = {
  cafes: 'cafes',
  restaurants: 'restaurants',
  accommodation: 'stays-hotel',
  'grocery-kirana': 'grocery-kirana',
  pharmacies: 'pharmacies',
  clinics: 'clinics',
  salons: 'salons-unisex',
};

export function categoryPhoto(slug: string): PhotoKey {
  return CATEGORY_PHOTO[slug] ?? 'cafes';
}
