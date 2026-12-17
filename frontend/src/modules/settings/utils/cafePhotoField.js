// Separate listing photos from legacy branding/hero media. Existing cafes keep
// their saved image until an explicit photo upload is published.
export function cafePhotoField(category, form) {
  const isCafe = !/HOTEL|STAY|RESORT|LODGE|HOSTEL/i.test(category || '')
    && /CAFE|CAFÉ|COFFEE|BAKERY|ROASTERY|\bTEA\b/i.test(category || '');
  const field = isCafe ? 'cafePhotoUrl' : 'logoUrl';
  const value = typeof form[field] === 'string' ? form[field].trim() : '';
  const legacy = [...(Array.isArray(form.coverPhotos) ? form.coverPhotos : []), form.legacyCoverUrl, form.logoUrl]
    .find(url => typeof url === 'string' && url.trim());
  return {
    isCafe, field, value,
    previewUrl: value || (isCafe ? legacy?.trim() || '' : ''),
    label: isCafe ? 'Café Photo' : 'Business Logo',
    uploadLabel: isCafe ? 'Upload Café Photo' : 'Upload Logo',
    changeLabel: isCafe ? 'Change Café Photo' : 'Change Logo',
    ariaLabel: isCafe ? 'Upload café photo' : 'Upload business logo',
  };
}
