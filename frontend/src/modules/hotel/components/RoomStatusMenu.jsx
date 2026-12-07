import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, LoaderCircle, X } from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';
import '../../settings/components/staffPanelDialog.css';
import './roomSetupDialog.css';

export default function RoomStatusMenu({ room, x, y, onClose, onSaved }) {
  const ref = useRef(null);
  const trigger = useRef(document.activeElement);
  const [position, setPosition] = useState({ left: x, top: y });
  const [status, setStatus] = useState(room.status);
  const [housekeeping, setHousekeeping] = useState(room.housekeepingStatus);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useLayoutEffect(() => {
    const rect = ref.current.getBoundingClientRect();
    setPosition({ left: Math.max(12, Math.min(x, window.innerWidth - rect.width - 12)), top: Math.max(12, Math.min(y, window.innerHeight - rect.height - 12)) });
    ref.current.querySelector('select')?.focus();
  }, [x, y, error]);
  useEffect(() => () => { if (trigger.current?.isConnected) trigger.current.focus?.(); }, []);
  useEffect(() => {
    const outside = event => { if (!saving && !ref.current?.contains(event.target)) onClose(); };
    const key = event => { if (event.key === 'Escape' && !saving) { event.stopPropagation(); onClose(); } };
    const dismiss = () => { if (!saving) onClose(); };
    document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', key, true);
    window.addEventListener('resize', dismiss);
    return () => { document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', key, true); window.removeEventListener('resize', dismiss); };
  }, [onClose, saving]);
  const save = async event => {
    event.preventDefault(); if (saving) return;
    setSaving(true); setError('');
    try {
      await hotelApi.updateRoom(room.id, { status, housekeepingStatus: housekeeping });
      onSaved(); onClose();
    } catch (err) { setError(safeErrorMessage(err, 'Could not update room status.')); }
    finally { setSaving(false); }
  };
  return createPortal(<div ref={ref} role="dialog" aria-modal="false" aria-labelledby="room-status-title" className="staff-panel-dialog room-status-menu" style={position} onContextMenu={event => event.preventDefault()}>
    <header><h2 id="room-status-title">Room #{room.number} status</h2><button type="button" aria-label="Close room status" disabled={saving} onClick={onClose}><X size={17} /></button></header>
    <form onSubmit={save}><fieldset disabled={saving}>
      <label>Room status<select aria-label="Room status" value={status} onChange={event => setStatus(event.target.value)}><option value="ACTIVE">Active / available</option><option value="OUT_OF_ORDER">Out of order / blocked</option></select></label>
      <label>Housekeeping status<select aria-label="Housekeeping status" value={housekeeping} onChange={event => setHousekeeping(event.target.value)}><option value="CLEAN">Clean</option><option value="DIRTY">Needs cleaning</option><option value="INSPECTED">Inspected</option><option value="OUT_OF_SERVICE">Out of service</option></select></label>
    </fieldset>{error && <p role="alert" className="staff-panel-error">{error}</p>}<button type="submit" className="staff-panel-submit" disabled={saving}>{saving ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />}{saving ? 'Saving...' : 'Save status'}</button></form>
  </div>, document.body);
}
