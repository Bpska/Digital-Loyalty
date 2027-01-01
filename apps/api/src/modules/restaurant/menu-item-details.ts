import { publicNutrition } from '../catalogue/menu-nutrition';
const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const strings = (value: unknown): string[] => Array.isArray(value)
  ? [...new Set(value.map(text).filter(Boolean))] : [];
const amount = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

/** Public owner-provided presentation fields only; never replace checkout price. */
export function customerMenuDetails(details: Record<string, unknown>, item: {
  mrp?: unknown; brand?: string | null; isVeg?: boolean | null;
  isSwitchEligible?: boolean; switchApproved?: boolean; switchPros?: unknown;
}) {
  const approvedSwitch = item.isSwitchEligible && item.switchApproved;
  const galleryImages = strings([details.image, details.imageUrl, details.photo,
    ...strings(details.gallery), ...strings(details.galleryImages)]);
  return {
    nutrition: publicNutrition(details.nutrition),
    servingSize: text(details.servingSize),
    unit: text(details.servingSize),
    itemType: text(details.itemType),
    foodPreference: text(details.foodPreference) || (item.isVeg === true ? 'Vegetarian' : item.isVeg === false ? 'Non-vegetarian' : ''),
    ingredients: strings(details.ingredients),
    customizations: strings(details.customizations),
    availableChannels: strings(details.availableChannels),
    dietaryTags: [...new Set([...strings(details.dietaryTags), ...strings(details.tags),
      ...(approvedSwitch ? strings(item.switchPros) : [])])],
    galleryImages,
    isHighlight: details.isHighlight === true,
    mrp: amount(item.mrp),
    sellingPrice: amount(details.sellingPrice),
    discountedPrice: amount(details.discountedPrice),
    brand: text(item.brand),
  };
}
