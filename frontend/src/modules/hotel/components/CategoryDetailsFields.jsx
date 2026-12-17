import { useState } from 'react';
import { BedDouble, Info } from 'lucide-react';
import BedTypeField from './BedTypeField';
import { normalizeBedType } from '../utils/bedType';

export const categoryNamePresets = [
  'Standard Room',
  'Deluxe Room',
  'Super Deluxe Room',
  'Executive Room',
  'Family Suite',
  'Suite',
];

export const categoryDetailsDefaults = { name: '', description: '', bedType: 'KING', maxAdults: 2, maxChildren: 0, maxOccupancy: 2, baseOccupancy: 2, sizeSqft: '', view: '', smoking: false };

export function categoryDetailsPayload(value) {
  const details = { name: value.name.trim(), description: value.description.trim(), bedType: normalizeBedType(value.bedType), view: value.view.trim(), smoking: value.smoking };
  if (details.name.length < 2) throw new Error('Enter a category name with at least 2 characters.');
  for (const field of ['maxAdults', 'maxChildren', 'maxOccupancy', 'baseOccupancy']) {
    details[field] = Number(value[field]);
    if (value[field] === '' || !Number.isInteger(details[field]) || details[field] < (field === 'maxChildren' ? 0 : 1)) throw new Error('Enter valid whole numbers for guest capacity.');
  }
  if (details.baseOccupancy > details.maxOccupancy || details.maxOccupancy > details.maxAdults + details.maxChildren) throw new Error('Maximum guests must fit the adult and child limits. Included guests cannot exceed maximum guests.');
  if (value.sizeSqft !== '' && value.sizeSqft != null) { details.sizeSqft = Number(value.sizeSqft); if (!Number.isInteger(details.sizeSqft) || details.sizeSqft < 1) throw new Error('Enter a room area greater than zero.'); }
  return details;
}

export default function CategoryDetailsFields({ value, onChange, hideCategoryName = false, minimal = false, sectionTitle = 'Category details', sectionSubtitle = 'Choose a default category or create a custom one.' }) {
  const set = (field, next) => onChange(previous => ({ ...previous, [field]: next }));
  const [customCategory, setCustomCategory] = useState(() => Boolean(value.name) && !categoryNamePresets.includes(value.name));
  const isCustomCategory = customCategory || (Boolean(value.name) && !categoryNamePresets.includes(value.name));
  const fields = <>
    {!hideCategoryName && <>
      <label className="room-setup-category">Category name
        <select
          aria-label="Category name"
          required={!isCustomCategory}
          value={isCustomCategory ? '__custom__' : (categoryNamePresets.includes(value.name) ? value.name : '')}
          onChange={event => {
            const selected = event.target.value;
            if (selected === '__custom__') {
              setCustomCategory(true);
              if (categoryNamePresets.includes(value.name)) set('name', '');
            } else {
              setCustomCategory(false);
              set('name', selected);
            }
          }}
        >
          <option value="">Select room category</option>
          {categoryNamePresets.map(name => <option key={name} value={name}>{name}</option>)}
          <option value="__custom__">Custom category</option>
        </select>
      </label>
      {isCustomCategory && (
        <label className="room-setup-category">Custom category name
          <input
            aria-label="Custom category name"
            required
            minLength={2}
            maxLength={160}
            placeholder="e.g. Honeymoon Pool Villa"
            value={value.name}
            onChange={event => set('name', event.target.value)}
          />
        </label>
      )}
    </>}
    {minimal ? (
      <label className="room-setup-category">Description <span>(Optional)</span><textarea aria-label="Category description" rows={2} placeholder="Short note about this category..." value={value.description} onChange={event => set('description', event.target.value)} /></label>
    ) : <>
      <BedTypeField value={value.bedType} onChange={next => set('bedType', next)} />
      <label>Room area (sq ft)<input aria-label="Room area" type="number" min="1" step="1" placeholder="Optional, e.g. 280" value={value.sizeSqft ?? ''} onChange={event => set('sizeSqft', event.target.value)} /></label>
      {[['maxAdults','Maximum adults',1],['maxChildren','Maximum children',0],['maxOccupancy','Maximum guests',1],['baseOccupancy','Guests included in base rate',1]].map(([field,label,min]) => <label key={field}>{label}<input aria-label={label} type="number" min={min} step="1" required value={value[field]} onChange={event => set(field, event.target.value)} /></label>)}
      <label className="room-setup-category">Description<textarea aria-label="Category description" rows={3} placeholder="Room layout, comfort and what guests can expect..." value={value.description} onChange={event => set('description', event.target.value)} /></label>
      <label>Room view<input aria-label="Room view" maxLength={100} placeholder="Optional, e.g. Garden view" value={value.view} onChange={event => set('view', event.target.value)} /></label>
      <label>Smoking policy<select aria-label="Smoking policy" value={value.smoking ? 'yes' : 'no'} onChange={event => set('smoking', event.target.value === 'yes')}><option value="no">Non-smoking rooms</option><option value="yes">Smoking permitted</option></select></label>
    </>}
  </>;
  if (hideCategoryName) return fields;
  return <section className="room-setup-section"><h3><BedDouble size={16} />{sectionTitle}</h3><p>{sectionSubtitle}</p><div className="room-setup-fields">{fields}</div>{!minimal && <p className="room-setup-info"><Info size={15} />Category uploads appear in its gallery. New room uploads always start empty and can be managed separately.</p>}</section>;
}
