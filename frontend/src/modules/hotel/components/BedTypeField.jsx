import { useState } from 'react';
import { bedTypePresets } from '../utils/bedType';

export default function BedTypeField({ value, onChange, presets = bedTypePresets, selectClassName = '' }) {
  const [custom, setCustom] = useState(() => !presets.some(([key]) => key === value));
  const isCustom = custom || !presets.some(([key]) => key === value);
  return <>
    <label>Bed type<select aria-label="Bed type" className={selectClassName} value={isCustom ? '__custom__' : value} onChange={event => {
      const nextCustom = event.target.value === '__custom__';
      setCustom(nextCustom);
      onChange(nextCustom ? '' : event.target.value);
    }}>
      {presets.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      <option value="__custom__">Add custom bed type</option>
    </select></label>
    {isCustom && <label>Custom bed type<input aria-label="Custom bed type" className={selectClassName} required maxLength={80} placeholder="e.g. Bunk Bed" value={value} onChange={event => onChange(event.target.value)} /></label>}
  </>;
}
