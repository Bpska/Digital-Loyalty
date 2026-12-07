// Read existing hotel content into the shared profile without overwriting edited branch metadata.
export function hotelProfileSource(branch, storefront) {
  const property = storefront?.property;
  if (!property) return branch;
  const profile = storefront.profile || {};
  const media = (storefront.media || []).filter((asset) => asset.url && !/\.(mp4|mov|webm)(\?|$)/i.test(asset.url));
  const photos = [...new Set([profile.coverImage, ...media.filter((asset) => asset.isCover).map((asset) => asset.url), ...media.map((asset) => asset.url)].filter(Boolean))];
  return {
    ...branch,
    addressLine1: branch.addressLine1 || property.addressLine1 || '',
    addressLine2: branch.addressLine2 || property.addressLine2 || '',
    city: branch.city || property.city || '', state: branch.state || property.state || '',
    postalCode: branch.postalCode || property.postalCode || '',
    latitude: branch.latitude ?? property.latitude, longitude: branch.longitude ?? property.longitude,
    phone: branch.phone || property.contactPhone || '',
    metadata: {
      tagline: profile.tagline || '', description: profile.description || property.description || '',
      hotelStarRating: property.starRating > 0 ? property.starRating : '', hotelContactEmail: property.contactEmail || '',
      coverPhotos: photos, checkInTime: property.checkInTime || '14:00', checkOutTime: property.checkOutTime || '11:00', houseRules: property.houseRules || '',
      ...(branch.metadata || {}),
    },
  };
}
