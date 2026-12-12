import { useEffect } from 'react';
import { Camera, Video, X } from 'lucide-react';
import { getImageUrl } from '@/shared/api/client';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import HotelMediaImage from './HotelMediaImage';
import '../../settings/components/staffPanelDialog.css';
import './roomSetupDialog.css';

export default function CategoryMediaGallery({ type, summary, onClose, onEditCategory, onEditRoom }) {
  const { panelRef, close } = useRightSlideExit(onClose);
  useEffect(() => { const trigger = document.activeElement; const previous = document.body.style.overflow; panelRef.current?.showModal(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = previous; trigger?.focus?.(); }; }, [panelRef]);
  return <dialog ref={panelRef} className="staff-panel-dialog category-media-gallery" aria-labelledby="category-gallery-title" onCancel={event => { if (event.target !== event.currentTarget) return; event.preventDefault(); close(); }}>
    <header className="staff-panel-header"><div><h2 id="category-gallery-title">{type.name}</h2><p>Category uploads and media from its rooms.</p></div><button type="button" className="staff-panel-close" aria-label="Close category gallery" onClick={close}><X size={20} /></button></header>
    <div className="staff-panel-body"><section className="category-gallery-details"><p>{type.description || 'No category description added yet.'}</p><p>{type.bedType} bed &middot; Up to {type.maxOccupancy} guests{type.sizeSqft ? ` · ${type.sizeSqft} sq ft` : ''}{type.view ? ` · ${type.view}` : ''}</p>{Array.isArray(type.amenities) && type.amenities.length > 0 && <div className="flex flex-wrap gap-1.5 pt-2">{type.amenities.map((entry, idx) => <span key={entry.amenityId || entry.code || idx} className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">{entry.amenity?.name || entry.name || entry.code}</span>)}</div>}</section>
      {summary.mediaAssets.length ? <div className="category-gallery-grid">{summary.mediaAssets.map(item => <figure key={item.id}>{item.tag === 'VIDEO' ? <video src={getImageUrl(item.url)} controls preload="metadata" /> : <HotelMediaImage src={getImageUrl(item.url)} alt={item.caption || item.tag} />}<figcaption><strong>{item.tag === 'VIDEO' ? <Video size={13} /> : <Camera size={13} />}{item.tag === 'VIDEO' ? 'Room video' : item.tag}</strong><span>{item.categoryUpload ? 'Category upload' : 'Room upload'}{item.roomNumbers.length ? ` · #${item.roomNumbers.join(', #')}` : ''}</span>{item.caption && <p>{item.caption}</p>}</figcaption></figure>)}</div> : <p className="room-setup-loading">No photos or videos yet. Add category media or upload media to one of its rooms.</p>}
      {summary.rooms.length > 0 && <section className="category-gallery-rooms"><h3>Rooms in this category</h3><p>Edit a room to manage its own details, photos and videos.</p>{summary.rooms.map(room => <button type="button" key={room.id} onClick={() => close(() => onEditRoom(room))}><strong>Room #{room.number}</strong><span>Floor {room.floor} · {room.housekeepingStatus.toLowerCase().replaceAll('_',' ')}</span><span>Edit room →</span></button>)}</section>}
    </div><footer className="staff-panel-actions"><button type="button" onClick={close}>Close</button><button type="button" className="staff-panel-submit" onClick={() => close(onEditCategory)}>Edit category</button></footer>
  </dialog>;
}
