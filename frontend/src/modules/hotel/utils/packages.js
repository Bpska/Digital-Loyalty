export async function readPropertyPackages(client, propertyId) {
  if (!propertyId) throw new Error('Choose a hotel property first.');
  const response = await client.get('/business/hotel/packages', { params: { propertyId } });
  const packages = response?.success === true && 'data' in response ? response.data : response;
  if (!Array.isArray(packages)) throw new Error('Could not read packages. Please retry.');
  return packages;
}

export function packageCreatePayload(form) {
  return {
    name: form.name, description: form.description, roomTypeId: form.roomTypeId || undefined,
    price: Number(form.packagePrice), durationNights: Number(form.minStayNights || 1),
    includedServices: form.includedServices ? form.includedServices.split(',').map(value => value.trim()).filter(Boolean) : [],
    validFrom: form.validFrom || undefined, validTo: form.validTo || undefined,
  };
}
