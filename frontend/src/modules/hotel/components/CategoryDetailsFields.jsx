import { BedDouble, Info } from 'lucide-react';

export const categoryDetailsDefaults = { name: '', description: '', bedType: 'KING', maxAdults: 2, maxChildren: 0, maxOccupancy: 2, baseOccupancy: 2, sizeSqft: '', view: '', smoking: false };

export function categoryDetailsPayload(value) {
  const details = { name: value.name.trim(), description: value.description.trim(), bedType: value.bedType.trim(), view: value.view.trim(), smoking: value.smoking };
  if (details.name.length < 2) throw new Error('Enter a category name with at least 2 characters.');
  for (const field of ['maxAdults', 'maxChildren', 'maxOccupancy', 'baseOccupancy']) {
    details[field] = Number(value[field]);
    if (value[field] === '' || !Number.isInteger(details[field]) || details[field] < (field === 'maxChildren' ? 0 : 1)) throw new Error('Enter valid whole numbers for guest capacity.');
  }
  if (details.baseOccupancy > details.maxOccupancy || details.maxOccupancy > details.maxAdults + details.maxChildren) throw new Error('Maximum guests must fit the adult and child limits. Included guests cannot exceed maximum guests.');
  if (value.sizeSqft !== '' && value.sizeSqft != null) { details.sizeSqft = Number(value.sizeSqft); if (!Number.isInteger(details.sizeSqft) || details.sizeSqft < 1) throw new Error('Enter a room area greater than zero.'); }
  return details;
}

export default function CategoryDetailsFields({ value, onChange }) {
  const set = (field, next) => onChange(previous => ({ ...previous, [field]: next }));
  return <section className="room-setup-section"><h3><BedDouble size={16} />Category details</h3><p>Describe the rooms in this category. Photos and videos can be added below.</p><div className="room-setup-fields">
    <label className="room-setup-category">Category name<input aria-label="Category name" required minLength={2} maxLength={160} placeholder="e.g. Deluxe double room" value={value.name} onChange={event => set('name', event.target.value)} /></label>
    <label>Bed type<select aria-label="Bed type" value={value.bedType} onChange={event => set('bedType', event.target.value)}>{!['KING','QUEEN','TWIN','SINGLE','DOUBLE'].includes(value.bedType) && <option value={value.bedType}>{value.bedType}</option>}<option value="KING">King bed</option><option value="QUEEN">Queen bed</option><option value="TWIN">Twin beds</option><option value="SINGLE">Single bed</option><option value="DOUBLE">Double bed</option></select></label>
    <label>Room area (sq ft)<input aria-label="Room area" type="number" min="1" step="1" placeholder="Optional, e.g. 280" value={value.sizeSqft ?? ''} onChange={event => set('sizeSqft', event.target.value)} /></label>
    {[['maxAdults','Maximum adults',1],['maxChildren','Maximum children',0],['maxOccupancy','Maximum guests',1],['baseOccupancy','Guests included in base rate',1]].map(([field,label,min]) => <label key={field}>{label}<input aria-label={label} type="number" min={min} step="1" required value={value[field]} onChange={event => set(field, event.target.value)} /></label>)}
    <label className="room-setup-category">Description<textarea aria-label="Category description" rows={3} placeholder="Room layout, comfort and what guests can expect..." value={value.description} onChange={event => set('description', event.target.value)} /></label>
    <label>Room view<input aria-label="Room view" maxLength={100} placeholder="Optional, e.g. Garden view" value={value.view} onChange={event => set('view', event.target.value)} /></label>
    <label>Smoking policy<select aria-label="Smoking policy" value={value.smoking ? 'yes' : 'no'} onChange={event => set('smoking', event.target.value === 'yes')}><option value="no">Non-smoking rooms</option><option value="yes">Smoking permitted</option></select></label>
  </div><p className="room-setup-info"><Info size={15} />Category uploads appear in its gallery. New room uploads always start empty and can be managed separately.</p></section>;
}
