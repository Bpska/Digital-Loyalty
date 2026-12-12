import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Info, LoaderCircle, X } from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { parseRoomNumbers } from '../utils/roomSetup';
import { safeErrorMessage } from '@/core/api/apiError';
import { createSecureId } from '@/shared/utils/secureId';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import '../../settings/components/staffPanelDialog.css';
import './roomSetupDialog.css';

export default function CopyRoomDialog({ propertyId, rooms, sourceRoomId, onClose, onSaved }) {
  const [sourceId, setSourceId] = useState(sourceRoomId || rooms[0]?.id || '');
  const [copies, setCopies] = useState('1');
  const [numbersText, setNumbersText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const saved = useRef(null);
  const request = useRef({});
  const { panelRef, close } = useRightSlideExit(() => { onClose(); if (saved.current) onSaved(saved.current); });
  const source = rooms.find(room => room.id === sourceId);
  let numbers = []; let previewError = '';
  try { numbers = parseRoomNumbers(numbersText); } catch (err) { previewError = err.message; }
  useEffect(() => {
    const trigger = document.activeElement; const previous = document.body.style.overflow;
    panelRef.current?.showModal(); document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; trigger?.focus?.(); };
  }, [panelRef]);
  const submit = async event => {
    event.preventDefault(); if (saving) return; setError('');
    try {
      const numbers = parseRoomNumbers(numbersText); const count = Number(copies);
      if (!source) throw new Error('Select the room to copy.');
      if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('Choose between 1 and 50 copies.');
      if (numbers.length !== count) throw new Error(`Enter ${count} unique room number${count === 1 ? '' : 's'}, one for each copy.`);
      const duplicates = numbers.filter(number => rooms.some(room => room.number === number));
      if (duplicates.length) throw new Error(`Room numbers already exist: ${duplicates.join(', ')}.`);
      const payload = { sourceRoomId: sourceId, copies: count, numbers };
      const hash = JSON.stringify(payload);
      if (request.current.hash !== hash) request.current = { hash, key: createSecureId() };
      setSaving(true);
      const result = await hotelApi.copyRoom(propertyId, payload, request.current.key);
      saved.current = result?.data || result; close();
    } catch (err) { setError(safeErrorMessage(err, err.message || 'Could not copy this room. Please try again.')); }
    finally { setSaving(false); }
  };
  return <dialog ref={panelRef} className="staff-panel-dialog hotel-copy-room" aria-labelledby="copy-room-title" onCancel={event => { if (event.target !== event.currentTarget) return; event.preventDefault(); if (!saving) close(); }}>
    <form className="staff-panel-form" onSubmit={submit}>
      <header className="staff-panel-header"><div className="room-setup-heading"><span className="staff-panel-heading-icon"><Copy size={20} /></span><div><h2 id="copy-room-title">Copy room</h2><p>Create rooms using an existing room's details and amenities.</p></div></div><button type="button" className="staff-panel-close" aria-label="Close copy room" disabled={saving} onClick={close}><X size={20} /></button></header>
      <div className="staff-panel-body"><fieldset disabled={saving}>
        <div className="room-setup-fields">
          <label className="room-setup-category">Room to copy<select aria-label="Room to copy" required value={sourceId} onChange={event => { setSourceId(event.target.value); setError(''); }}>{rooms.map(room => <option key={room.id} value={room.id}>#{room.number} - {room.roomTypeName}</option>)}</select></label>
          <label>Number of copies<input aria-label="Number of copies" type="number" min="1" max="50" step="1" required value={copies} onChange={event => { setCopies(event.target.value); setError(''); }} /><small>Create up to 50 rooms at a time.</small></label>
          <label>New room numbers<input aria-label="New room numbers" required placeholder="201, 202, 203 or 201-203" value={numbersText} onChange={event => { setNumbersText(event.target.value); setError(''); }} /><small>Use a unique number for every new room.</small></label>
        </div>
        {source && <div className="room-copy-summary"><h3>Details to copy</h3><p><strong>{source.roomTypeName}</strong> &middot; Floor {source.floor} &middot; {source.bedType}</p><p>Capacity: {source.maxOccupancy} guests. All amenities and category settings stay linked to this category.</p><p>New rooms start active and clean. Guest bookings, payments and current occupancy are not copied.</p></div>}
        <p className="room-setup-info"><Info size={16} />New rooms inherit this category's gallery and amenities. Add a room-specific gallery only when needed.</p>
        {numbersText && <div className="room-copy-preview"><strong>{numbers.length} of {copies || 0} room numbers entered</strong>{previewError ? <p role="alert">{previewError}</p> : <div>{numbers.map(number => <span key={number}>#{number}</span>)}</div>}</div>}
      </fieldset></div>
      <footer className="staff-panel-actions room-setup-footer"><div>{error && <p role="alert" className="staff-panel-error">{error}</p>}</div><button type="button" disabled={saving} onClick={close}>Cancel</button><button type="submit" className="staff-panel-submit" disabled={saving || !source}>{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{saving ? 'Creating rooms...' : 'Create copies'}</button></footer>
    </form>
  </dialog>;
}
