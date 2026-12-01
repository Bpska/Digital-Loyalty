const branchFields = [
  'phone', 'addressLine1', 'addressLine2', 'city', 'state',
  'postalCode', 'latitude', 'longitude',
];

// PATCH only edited branch fields. Legacy values and account-phone fallbacks
// must not be revalidated or written when publishing profile photos.
export function branchProfilePatch(payload, form, initialForm) {
  const patch = { ...payload };
  if (!initialForm) return patch;
  for (const field of branchFields) {
    if (String(form[field] ?? '').trim() === String(initialForm[field] ?? '').trim()) {
      delete patch[field];
    }
  }
  return patch;
}

export function profileValidationMessage(error, fallback) {
  const details = error?.details?.details ?? error?.details
    ?? error?.response?.data?.error?.details ?? error?.response?.data?.message;
  const messages = Array.isArray(details) ? details.filter((value) => typeof value === 'string') : [];
  return messages.length ? messages.join(', ') : fallback;
}
