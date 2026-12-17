export async function readPropertySeasonalPrices(client, propertyId) {
  if (!propertyId) throw new Error('Choose a hotel property first.');
  const response = await client.get('/business/hotel/seasonal-pricing', { params: { propertyId } });
  const rules = response?.success === true && 'data' in response ? response.data : response;
  if (!Array.isArray(rules)) throw new Error('Could not read seasonal pricing. Please retry.');
  return rules;
}

export function seasonalRuleStatus(rule, timeZone = 'Asia/Kolkata', now = new Date()) {
  if (!rule.isActive) return 'Paused';
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
  if (today < String(rule.startDate).slice(0, 10)) return 'Scheduled';
  if (today > String(rule.endDate).slice(0, 10)) return 'Expired';
  return 'Live Now';
}

export function seasonalAdjustmentValue(value, isMultiplier = false) {
  const amount = Number(value);
  return isMultiplier ? Math.round((amount - 1) * 10000) / 100 : amount;
}
