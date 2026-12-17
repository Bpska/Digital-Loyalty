import {
  Wifi,
  Laptop,
  Users,
  Leaf,
  ParkingSquare,
  Accessibility,
  Sun,
  Wind,
  Music,
  ShoppingBag,
  PawPrint,
  Plug,
  CreditCard,
  Utensils,
  Truck,
  Sparkles,
  ShieldCheck,
  Coffee,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export const FACILITY_ICON_OPTIONS = [
  { key: 'wifi', label: 'Wi-Fi', Icon: Wifi },
  { key: 'laptop', label: 'Work Friendly', Icon: Laptop },
  { key: 'groups', label: 'Groups / Seating', Icon: Users },
  { key: 'veg', label: 'Veg / Organic', Icon: Leaf },
  { key: 'parking', label: 'Parking', Icon: ParkingSquare },
  { key: 'accessible', label: 'Accessible', Icon: Accessibility },
  { key: 'outdoor', label: 'Outdoor', Icon: Sun },
  { key: 'ac', label: 'Air Conditioned', Icon: Wind },
  { key: 'music', label: 'Music & Vibe', Icon: Music },
  { key: 'takeaway', label: 'Takeaway', Icon: ShoppingBag },
  { key: 'pet', label: 'Pet Friendly', Icon: PawPrint },
  { key: 'power', label: 'Power Outlets', Icon: Plug },
  { key: 'payment', label: 'Digital / Card Pay', Icon: CreditCard },
  { key: 'kitchen', label: 'Kitchen / Dining', Icon: Utensils },
  { key: 'delivery', label: 'Delivery', Icon: Truck },
  { key: 'sparkles', label: 'Spa / Lounge', Icon: Sparkles },
  { key: 'security', label: 'Sanitized / Security', Icon: ShieldCheck },
  { key: 'coffee', label: 'Coffee / Brews', Icon: Coffee },
  { key: 'clock', label: '24/7 Service', Icon: Clock },
  { key: 'check', label: 'General Amenity', Icon: CheckCircle2 },
];

const ICON_MAP = Object.fromEntries(FACILITY_ICON_OPTIONS.map((o) => [o.key, o.Icon]));

export function inferFacilityIconKey(rawName) {
  const s = String(rawName || '').toLowerCase();
  if (/wi-?fi|internet/.test(s)) return 'wifi';
  if (/laptop|work friendly|workspace|desk|cowork/.test(s)) return 'laptop';
  if (/group|family|walk-in|senior/.test(s)) return 'groups';
  if (/veg|vegan|gluten|herbal|organic|fresh daily/.test(s)) return 'veg';
  if (/parking|valet/.test(s)) return 'parking';
  if (/accessible|wheelchair/.test(s)) return 'accessible';
  if (/outdoor|patio|rooftop|pool/.test(s)) return 'outdoor';
  if (/\bac\b|air[-\s]?condition|cold-chain/.test(s)) return 'ac';
  if (/music|vibe|game/.test(s)) return 'music';
  if (/takeaway|pickup|bulk/.test(s)) return 'takeaway';
  if (/pet/.test(s)) return 'pet';
  if (/power|outlet|charging|backup/.test(s)) return 'power';
  if (/upi|card|payment|digital/.test(s)) return 'payment';
  if (/dining|kitchen|chef|breakfast|room service/.test(s)) return 'kitchen';
  if (/delivery|shuttle/.test(s)) return 'delivery';
  if (/bridal|vip|styling|wash|sanitized|cctv|security/.test(s)) return /cctv|sanitiz|security/.test(s) ? 'security' : 'sparkles';
  if (/coffee|tea|brew|bakery/.test(s)) return 'coffee';
  if (/24\/7|emergency|front desk|hour/.test(s)) return 'clock';
  return 'check';
}

export function resolveFacilityIconKey(name, facilityIcons = {}) {
  const explicit = facilityIcons?.[name];
  if (typeof explicit === 'string' && ICON_MAP[explicit]) return explicit;
  return inferFacilityIconKey(name);
}

export function getFacilityIconComponent(iconKey) {
  return ICON_MAP[iconKey] || CheckCircle2;
}
