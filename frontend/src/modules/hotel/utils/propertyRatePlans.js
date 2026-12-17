export async function readPropertyRatePlans(client, propertyId) {
  if (!propertyId) throw new Error('Choose a hotel property first.');
  const response = await client.get(`/business/hotel/properties/${encodeURIComponent(propertyId)}/rate-plans`);
  const plans = response?.success === true && 'data' in response ? response.data : response;
  if (!Array.isArray(plans)) throw new Error('Could not read the property rate plans. Please retry.');
  return plans;
}
