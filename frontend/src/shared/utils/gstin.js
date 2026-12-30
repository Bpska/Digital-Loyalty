/**
 * Official Indian GSTIN (15-character) validator & parser.
 * Format: [2-digit State/UT Code][10-char PAN][Entity 1-9/A-Z][Z][Mod-36 Checksum]
 */

export const GST_STATE_CODES = Object.freeze({
  '01': 'Jammu & Kashmir',
  '02': 'Himachal Pradesh',
  '03': 'Punjab',
  '04': 'Chandigarh',
  '05': 'Uttarakhand',
  '06': 'Haryana',
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '10': 'Bihar',
  '11': 'Sikkim',
  '12': 'Arunachal Pradesh',
  '13': 'Nagaland',
  '14': 'Manipur',
  '15': 'Mizoram',
  '16': 'Tripura',
  '17': 'Meghalaya',
  '18': 'Assam',
  '19': 'West Bengal',
  '20': 'Jharkhand',
  '21': 'Odisha',
  '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '26': 'Dadra & Nagar Haveli and Daman & Diu',
  '27': 'Maharashtra',
  '29': 'Karnataka',
  '30': 'Goa',
  '31': 'Lakshadweep',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '34': 'Puducherry',
  '35': 'Andaman & Nicobar Islands',
  '36': 'Telangana',
  '37': 'Andhra Pradesh',
  '38': 'Ladakh',
  '97': 'Other Territory',
  '99': 'Centre Jurisdiction',
});

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export function normalizeGstin(value) {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 15);
}

export function computeGstinChecksum(first14) {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const code = GSTIN_CHARS.indexOf(first14[i]);
    if (code === -1) return null;
    const factor = i % 2 === 0 ? 1 : 2;
    const product = code * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }
  const checkCode = (36 - (sum % 36)) % 36;
  return GSTIN_CHARS[checkCode];
}

/**
 * Validates an optional Indian GSTIN.
 * Returns { valid: boolean, error: string, stateCode?: string, stateName?: string, pan?: string }.
 */
export function validateGstin(rawValue) {
  const value = String(rawValue || '').trim().toUpperCase();
  if (!value) {
    return { valid: true, error: '' };
  }

  if (!/^[A-Z0-9]+$/.test(value)) {
    return { valid: false, error: 'GSTIN can only contain letters (A-Z) and numbers (0-9).' };
  }

  if (value.length !== 15) {
    return { valid: false, error: 'GSTIN must be exactly 15 characters.' };
  }

  const stateCode = value.slice(0, 2);
  const stateName = GST_STATE_CODES[stateCode];
  if (!stateName) {
    return { valid: false, error: `Invalid state code "${stateCode}" in first 2 digits.` };
  }

  const pan = value.slice(2, 12);
  if (!PAN_REGEX.test(pan)) {
    return { valid: false, error: 'Characters 3 to 12 must be a valid PAN (e.g. ABCDE1234F).' };
  }

  const entityCode = value[12];
  if (!/^[1-9A-Z]$/.test(entityCode)) {
    return { valid: false, error: '13th character (entity code) must be 1-9 or A-Z.' };
  }

  if (value[13] !== 'Z') {
    return { valid: false, error: '14th character of GSTIN must be "Z".' };
  }

  const expectedCheck = computeGstinChecksum(value.slice(0, 14));
  if (value[14] !== expectedCheck) {
    return {
      valid: false,
      error: 'Invalid GSTIN checksum (15th character). Please double-check the number.',
    };
  }

  return {
    valid: true,
    error: '',
    stateCode,
    stateName,
    pan,
  };
}
