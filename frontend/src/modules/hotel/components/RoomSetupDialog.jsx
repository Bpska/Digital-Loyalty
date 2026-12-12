import { useEffect, useRef, useState } from 'react';
import { Bath, BedDouble, Camera, Check, CheckCircle2, ChevronDown, ImagePlus, Info, LoaderCircle, Search, ShieldCheck, Sparkles, Video, X } from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { getImageUrl } from '@/shared/api/client';
import { safeErrorMessage } from '@/core/api/apiError';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import { parseRoomNumbers, selectedAmenityCodes } from '../utils/roomSetup';
import CategoryDetailsFields, { categoryDetailsDefaults, categoryDetailsPayload } from './CategoryDetailsFields';
import HotelMediaImage from './HotelMediaImage';
import CountBadge from '@/shared/components/ui/CountBadge';
import { extractPhotoUrls, updateBranchHighlightPhotos } from '@/shared/utils/highlightsHelper';
import { createSecureId } from '@/shared/utils/secureId';
import '../../settings/components/staffPanelDialog.css';
import './roomSetupDialog.css';

const uid = createSecureId;
const preview = item => item.previewUrl || getImageUrl(item.url);
const readData = file => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error(`Could not read ${file.name}.`)); reader.readAsDataURL(file); });

export default function RoomSetupDialog({ propertyId, roomTypes, existingRooms, initialRoomTypeId, editing = false, mediaRoom = null, editRoom = null, categoryEditor = false, onClose, onSaved, onAddCategory }) {
  const [typeId, setTypeId] = useState(initialRoomTypeId || (!categoryEditor ? roomTypes[0]?.id : '') || '');
  const [categoryDetails, setCategoryDetails] = useState(() => { const type = roomTypes.find(item => item.id === initialRoomTypeId); return type && categoryEditor && editing ? Object.fromEntries(Object.keys(categoryDetailsDefaults).map(key => [key, type[key] ?? categoryDetailsDefaults[key]])) : { ...categoryDetailsDefaults }; });
  const [numbersText, setNumbersText] = useState(editRoom?.number || '');
  const [floor, setFloor] = useState(editRoom?.floor || '1');
  const [options, setOptions] = useState(null);
  const [codes, setCodes] = useState([]);
  const [media, setMedia] = useState([]);
  const [inheritAmenities, setInheritAmenities] = useState(!editRoom || editRoom.amenityCodes == null);
  const [useOwnMedia, setUseOwnMedia] = useState(Boolean(editRoom?.usesOwnMedia || mediaRoom));
  const [removed, setRemoved] = useState([]);
  const [amenitySearch, setAmenitySearch] = useState('');
  const [expandedAmenityGroups, setExpandedAmenityGroups] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [addToHighlights, setAddToHighlights] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const blobs = useRef(new Set()); const uploaded = useRef(new Map()); const request = useRef({});
  const saved = useRef(null);
  const loadedEditRoom = useRef(null);
  const { panelRef, close } = useRightSlideExit(() => { onClose(saved.current); if (saved.current) onSaved(saved.current); });
  const type = roomTypes.find(type => type.id === typeId);
  const creatingRooms = !categoryEditor && !editing && !mediaRoom && !editRoom;
  const inheritedCategoryMedia = type?.mediaAssets || [];
  const inheritedCategoryAmenityCodes = selectedAmenityCodes(type);
  useEffect(() => { if (!categoryEditor && !typeId && roomTypes.length) setTypeId(initialRoomTypeId || roomTypes[0].id); }, [typeId, initialRoomTypeId, roomTypes]);
  useEffect(() => {
    const dialog = panelRef.current; const trigger = document.activeElement;
    dialog?.showModal(); const previous = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; for (const url of blobs.current) URL.revokeObjectURL(url); trigger?.focus?.(); };
  }, [panelRef]);
  useEffect(() => { let alive = true; hotelApi.getRoomSetupOptions().then(result => { if (!result?.photoCategories || !result?.amenities) throw new Error('Could not load room options. Close and try again.'); if (alive) setOptions(result); }).catch(err => { if (alive) setError(safeErrorMessage(err, 'Could not load room options. Close and try again.')); }); return () => { alive = false; }; }, []);
  useEffect(() => {
    if (categoryEditor && !editing) return;
    if (editRoom && loadedEditRoom.current === editRoom.id) return;
    if (editRoom) loadedEditRoom.current = editRoom.id;
    setCodes(Array.isArray(editRoom?.amenityCodes) ? editRoom.amenityCodes : selectedAmenityCodes(type));
    setInheritAmenities(!editRoom || editRoom.amenityCodes == null);
    const nextOwnMedia = Boolean(editRoom?.usesOwnMedia || mediaRoom);
    setUseOwnMedia(nextOwnMedia);
    const assets = editRoom ? (editRoom.usesOwnMedia ? editRoom.mediaAssets || [] : []) : mediaRoom ? mediaRoom.mediaAssets || [] : type?.mediaAssets || [];
    if (!creatingRooms) setMedia(assets.map(item => ({ ...item, clientId: item.id })));
    else if (!nextOwnMedia) setMedia([]);
    setRemoved([]); setError('');
  }, [typeId, type?.id, mediaRoom?.id, editRoom?.id]);
  const remove = item => {
    setMedia(previous => previous.filter(value => value.clientId !== item.clientId));
    if (item.id) setRemoved(previous => [...previous, item.id]);
    if (item.previewUrl) { URL.revokeObjectURL(item.previewUrl); blobs.current.delete(item.previewUrl); }
  };
  const addFiles = (event, tag) => {
    const files = [...(event.currentTarget.files || [])]; event.currentTarget.value = ''; setError('');
    const isVideo = tag === 'VIDEO';
    if (media.length + files.length > 50) { setError('Keep up to 50 photos and videos in a room category.'); return; }
    const invalid = files.find(file => !(isVideo ? ['video/mp4', 'video/webm', 'video/quicktime'] : ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']).includes(file.type) || file.size > (isVideo ? 30 : 8) * 1024 * 1024);
    if (invalid) { setError(isVideo ? 'Choose an MP4, WebM or MOV video up to 30 MB.' : 'Choose JPG, PNG, WebP, AVIF or GIF photos up to 8 MB each.'); return; }
    if (creatingRooms || editRoom) setUseOwnMedia(true);
    const hasCover = media.some(item => item.tag !== 'VIDEO' && item.isCover);
    const added = files.map((file, index) => { const previewUrl = URL.createObjectURL(file); blobs.current.add(previewUrl); return { clientId: uid(), file, previewUrl, tag, caption: '', name: file.name, isCover: !isVideo && !hasCover && index === 0 }; });
    setMedia(previous => [...previous, ...added]);
  };
  const submit = async event => {
    event.preventDefault(); if (saving) return; setError('');
    try {
      if ((!categoryEditor && !typeId) || !propertyId) throw new Error('Choose a hotel property and room category first.');
      const numbers = categoryEditor ? [] : editRoom ? [numbersText.trim()] : editing ? [] : parseRoomNumbers(numbersText);
      if (!categoryEditor && (!editing || editRoom) && (!numbers.length || !numbers[0])) throw new Error('Enter at least one room number.');
      const duplicates = numbers.filter(number => existingRooms.some(room => room.id !== editRoom?.id && String(room.number).trim() === number));
      if (duplicates.length) throw new Error(`These room numbers already exist: ${duplicates.join(', ')}.`);
      if (!categoryEditor && !floor.trim()) throw new Error('Enter the floor level.');
      const details = categoryEditor ? categoryDetailsPayload(categoryDetails) : null;
      setSaving(true);
      const photos = media.filter(item => item.tag !== 'VIDEO');
      const coverId = photos.find(item => item.isCover)?.clientId || photos[0]?.clientId;
      const files = [];
      for (const [index, item] of media.entries()) {
        let url = item.url || uploaded.current.get(item.clientId);
        if (!url) { setUploadProgress(`Uploading ${index + 1} of ${media.length}…`); const result = await hotelApi.uploadMediaFile(await readData(item.file), item.file.name); url = result?.url || result?.data?.url; if (!url) throw new Error(`Upload failed for ${item.file.name}.`); uploaded.current.set(item.clientId, url); }
        const { id, caption } = item;
        const tag = item.tag === 'VIDEO' || options.photoCategories.some(category => category.tag === item.tag) ? item.tag : 'Room Photo';
        files.push({ ...(id ? { id } : {}), url, tag, caption, isCover: item.clientId === coverId });
      }
      const payload = categoryEditor
        ? { ...(editing ? { roomTypeId: typeId } : {}), details, amenityCodes: codes, media: files, removeMediaIds: removed }
        : { mode: editRoom ? 'EDIT_ROOM' : mediaRoom ? 'ROOM_MEDIA' : editing ? 'CATEGORY_DETAILS' : 'CREATE_ROOMS', ...(editRoom || mediaRoom ? { roomId: (editRoom || mediaRoom).id } : {}), numbers, floor: floor.trim(), roomTypeId: typeId, amenityCodes: codes, inheritAmenities, useOwnMedia: useOwnMedia || files.length > 0, media: files, removeMediaIds: removed };
      const hash = JSON.stringify(payload); if (request.current.hash !== hash) request.current = { hash, key: uid() };
      setUploadProgress('Saving room details…');
      const result = await (categoryEditor ? hotelApi.saveCategorySetup(propertyId, payload, request.current.key) : hotelApi.saveRoomSetup(propertyId, payload, request.current.key));
      const roomPhotoUrls = extractPhotoUrls(files);
      if (addToHighlights && roomPhotoUrls.length > 0) {
        await updateBranchHighlightPhotos({ urls: roomPhotoUrls, action: 'add' }).catch(() => {});
      }
      saved.current = result?.data || result; close();
    } catch (err) { setError(safeErrorMessage(err, err.message || 'Could not save this room. Please try again.')); }
    finally { setSaving(false); setUploadProgress(''); }
  };
  const groups = [...new Set((options?.amenities || []).map(item => item.category))];

  return <dialog ref={panelRef} className={`staff-panel-dialog hotel-room-setup ${categoryEditor ? 'hotel-category-setup' : ''}`} aria-labelledby="room-setup-title" onCancel={event => {
    // File pickers also emit cancel; only a cancellation of this dialog should close it.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (!saving) close();
  }}>
    <form className="staff-panel-form" onSubmit={submit}>
      <header className="staff-panel-header"><div className="room-setup-heading"><span className="staff-panel-heading-icon"><BedDouble size={21} /></span><div><h2 id="room-setup-title">{categoryEditor ? (editing ? 'Edit room category' : 'Add room category') : editRoom ? `Edit room #${editRoom.number}` : mediaRoom ? `Photos & video for room #${mediaRoom.number}` : editing ? 'Edit room photos & amenities' : 'Add hotel rooms & media'}</h2><p>{categoryEditor ? 'Category details, photos by area and videos.' : 'Room details, photos, videos and amenities.'}</p></div></div><button className="staff-panel-close" type="button" disabled={saving} aria-label="Close room setup" onClick={close}><X size={20} /></button></header>
      <div className="room-setup-steps"><span><BedDouble size={14} />{categoryEditor ? '1. Category details' : '1. Room details'}</span><span><Camera size={14} />2. Photos & video</span>{!mediaRoom && <span><ShieldCheck size={14} />3. Amenities</span>}</div>
      <div className="staff-panel-body room-setup-body"><fieldset disabled={saving} className={`room-setup-layout ${mediaRoom ? 'room-setup-media-only' : ''}`}>
        <div className="room-setup-main">
          {categoryEditor ? <CategoryDetailsFields value={categoryDetails} onChange={setCategoryDetails} /> : <section className="room-setup-section"><h3><BedDouble size={16} />Room details</h3><div className="room-setup-fields">
            {(!editing || editRoom) && <label>{editRoom ? 'Room number' : 'Room number(s)'}<input aria-label="Room numbers" required maxLength={editRoom ? 40 : undefined} placeholder={editRoom ? "e.g. 101" : "101, 102 or 101-105"} value={numbersText} onChange={event => setNumbersText(event.target.value)} /><small>{editRoom ? 'Use a unique room number.' : 'Add one room, a comma-separated list or a range (up to 50).'}</small></label>}
            {(!editing || editRoom) && <label>Floor level<input aria-label="Floor level" required maxLength={40} placeholder="e.g. 1 or Ground floor" value={floor} onChange={event => setFloor(event.target.value)} /></label>}
            <label className="room-setup-category"><span>Room category {!editing && <button type="button" onClick={() => close(onAddCategory)}>+ Add category</button>}</span><select aria-label="Room category" required value={typeId} onChange={event => setTypeId(event.target.value)} disabled={editing && !editRoom}><option value="">Choose a category</option>{roomTypes.map(item => <option value={item.id} key={item.id}>{item.name} · {item.bedType}</option>)}</select>{type && <small>{type.maxAdults} adults · {type.maxChildren || 0} children · up to {type.maxOccupancy} guests</small>}</label>
          </div><p className="room-setup-info"><Info size={15} />{creatingRooms ? `Inheriting from "${type?.name || 'category'}": ${inheritedCategoryMedia.filter(m => m.tag !== 'VIDEO').length} photo(s) and ${inheritedCategoryAmenityCodes.length} amenity item(s). Room-specific media or amenity changes are optional.` : editRoom ? 'Room photos and custom amenities override the selected category only when enabled. Otherwise category defaults remain shared.' : mediaRoom ? 'These photos and videos belong only to this room. Other rooms keep their own media.' : 'Category photos and amenities are shared only by rooms using category defaults.'}</p></section>}
          <section className="room-setup-section"><div className="room-setup-section-top"><div>{!categoryEditor && <label className="room-setup-info"><input type="checkbox" checked={useOwnMedia} onChange={event => { setUseOwnMedia(event.target.checked); if (!event.target.checked) { setMedia([]); setRemoved([]); setAddToHighlights(false); } }} /><span>Use room-specific photos and video. Otherwise this room inherits the category gallery ({inheritedCategoryMedia.filter(m => m.tag !== 'VIDEO').length} photo{inheritedCategoryMedia.filter(m => m.tag !== 'VIDEO').length === 1 ? '' : 's'}).</span></label>}<h3><Camera size={16} />{categoryEditor ? 'Category photos by area' : 'Photos by area'}</h3><p>{categoryEditor ? 'Shared across all rooms in this category unless overridden. Choose one cover photo.' : useOwnMedia ? 'Upload photos specific to this room by area and choose one cover photo.' : 'Currently inheriting the shared category gallery below.'}</p></div><CountBadge count={(!categoryEditor && !useOwnMedia ? inheritedCategoryMedia : media).filter(item => item.tag !== 'VIDEO').length} className="room-setup-count" /></div>
            {!categoryEditor && !useOwnMedia ? (
              inheritedCategoryMedia.filter(item => item.tag !== 'VIDEO').length > 0 ? (
                <div className="room-photo-previews">
                  {inheritedCategoryMedia.filter(item => item.tag !== 'VIDEO').map(item => (
                    <figure key={item.id}>
                      <div>
                        <HotelMediaImage src={getImageUrl(item.url)} alt={item.caption || item.tag} />
                        <span className="room-photo-cover">{item.isCover ? 'Inherited Cover' : item.tag}</span>
                      </div>
                      {item.caption && <p className="text-[11px] text-slate-600 px-1 pt-1 truncate">{item.caption}</p>}
                    </figure>
                  ))}
                </div>
              ) : (
                <p className="room-setup-loading">No category photos configured yet. Switch to &ldquo;Use room-specific photos&rdquo; or add photos on the category.</p>
              )
            ) : !options ? <p className="room-setup-loading"><LoaderCircle size={16} className="animate-spin" />Loading photo categories…</p> : <div className="room-photo-categories">{options.photoCategories.map(category => <div className="room-photo-category" key={category.tag}><div><h4>{category.tag === 'Bathroom' ? <Bath size={15} /> : category.tag === 'Bed' ? <BedDouble size={15} /> : <Camera size={15} />}{category.label}</h4><p>{category.hint}</p></div>
              <div className="room-photo-previews">{media.filter(item => item.tag === category.tag || (category.tag === 'Room Photo' && item.tag !== 'VIDEO' && !options.photoCategories.some(option => option.tag === item.tag))).map(item => <figure key={item.clientId}><div><HotelMediaImage src={preview(item)} alt={item.caption || category.label} /><button type="button" className="room-photo-remove" aria-label={`Remove ${item.name || item.caption || category.label}`} onClick={() => remove(item)}><X size={13} /></button><button type="button" className="room-photo-cover" aria-pressed={item.isCover} onClick={() => setMedia(previous => previous.map(value => ({ ...value, isCover: value.clientId === item.clientId })))}>{item.isCover ? <Check size={12} /> : null}{item.isCover ? 'Cover' : 'Set cover'}</button></div><input aria-label={`Caption for ${item.name || category.label}`} placeholder="Photo caption (optional)" maxLength={240} value={item.caption || ''} onChange={event => setMedia(previous => previous.map(value => value.clientId === item.clientId ? { ...value, caption: event.target.value } : value))} /></figure>)}</div>
              <label className="room-photo-upload"><ImagePlus size={17} /><span>Add {category.label.toLowerCase()} photos</span><input type="file" aria-label={`Upload ${category.label.toLowerCase()} photos`} accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple onChange={event => addFiles(event, category.tag)} /></label>
            </div>)}</div>}<p className="room-setup-file-hint">JPG, PNG, WebP, AVIF or GIF · up to 8 MB per photo.</p>
            {media.some(item => item.tag !== 'VIDEO') && (categoryEditor || useOwnMedia) && (
              <label className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addToHighlights}
                  onChange={(event) => setAddToHighlights(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-amber-400 accent-amber-600"
                />
                <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-amber-600 shrink-0" />
                  <span>Add uploaded photo(s) to Profile Highlights</span>
                </span>
              </label>
            )}
          </section>
          <section className="room-setup-section"><h3><Video size={16} />Room walkthrough video <span>Optional</span></h3><p>Help guests understand the room layout before booking.</p><div className="room-setup-video-list">{(categoryEditor || useOwnMedia ? media : inheritedCategoryMedia).filter(item => item.tag === 'VIDEO').map(item => <div key={item.clientId || item.id}><video src={preview(item)} controls preload="metadata" />{(categoryEditor || useOwnMedia) && <button type="button" aria-label="Remove room video" onClick={() => remove(item)}><X size={15} />Remove video</button>}</div>)}</div>{(categoryEditor || useOwnMedia) && <><label className="room-video-upload"><Video size={17} />Upload room video<input type="file" aria-label="Upload room video" accept="video/mp4,video/webm,video/quicktime" onChange={event => addFiles(event, 'VIDEO')} /></label><p className="room-setup-file-hint">MP4, WebM or MOV · up to 30 MB per video.</p></>}</section>
        </div>
        {!mediaRoom && <section className="room-setup-section room-setup-amenities"><div className="room-setup-section-top"><div><h3><ShieldCheck size={16} />{categoryEditor ? 'Category amenities' : 'Room amenities'}</h3><p>{categoryEditor ? 'Shared defaults inherited by all rooms in this category.' : 'Open a category group to customize or inherit shared defaults.'}</p></div><CountBadge count={codes.length} className="room-setup-count" /></div>{!categoryEditor && <label className="room-setup-info"><input type="checkbox" checked={inheritAmenities} onChange={event => { const nextInherit = event.target.checked; setInheritAmenities(nextInherit); if (nextInherit) setCodes(selectedAmenityCodes(type)); }} /><span>Use category amenities ({inheritedCategoryAmenityCodes.length})</span></label>}<label className="room-amenity-search"><Search size={15} /><input aria-label="Search room amenities" placeholder="Search Wi-Fi, AC, bathtub, balcony…" value={amenitySearch} onChange={event => { setAmenitySearch(event.target.value); setExpandedAmenityGroups({}); }} /></label>
          {!options ? <p className="room-setup-loading">Loading amenities...</p> : groups.map((group, index) => {
            const items = options.amenities.filter(item => item.category === group && item.name.toLowerCase().includes(amenitySearch.trim().toLowerCase()));
            const expanded = expandedAmenityGroups[group] ?? Boolean(amenitySearch.trim());
            const selected = options.amenities.filter(item => item.category === group && codes.includes(item.code)).length;
            return items.length ? <div className="room-amenity-group" key={group}>
              <h4><button type="button" className="room-amenity-toggle" aria-expanded={expanded} aria-controls={`room-amenities-${index}`} onClick={() => setExpandedAmenityGroups(previous => ({ ...previous, [group]: !expanded }))}>
                <span>{group}</span><CountBadge count={selected} className="room-setup-count" /><ChevronDown size={16} className={expanded ? 'is-expanded' : ''} />
              </button></h4>
              <div id={`room-amenities-${index}`} className="room-amenity-options" hidden={!expanded}>{items.map(item => <label key={item.code} data-selected={codes.includes(item.code)}><input type="checkbox" disabled={!categoryEditor && inheritAmenities} checked={codes.includes(item.code)} onChange={() => setCodes(previous => previous.includes(item.code) ? previous.filter(code => code !== item.code) : [...previous, item.code])} /><span>{item.name}</span>{codes.includes(item.code) && <CheckCircle2 size={13} />}</label>)}</div>
            </div> : null;
          })}
          {options && !options.amenities.some(item => item.name.toLowerCase().includes(amenitySearch.trim().toLowerCase())) && <p className="room-setup-loading">No matching amenities. Try another search.</p>}
        </section>}
      </fieldset></div>
      <footer className="staff-panel-actions room-setup-footer"><div>{error ? <p role="alert" className="staff-panel-error">{error}</p> : <p>{saving ? uploadProgress : categoryEditor ? 'Category details, photos and videos are saved together.' : editRoom ? `Changes update room #${editRoom.number}.` : mediaRoom ? `Changes update media for room #${mediaRoom.number}.` : editing ? 'Changes update this room category.' : 'Room inventory, photos and amenities are saved together.'}</p>}</div><button type="button" disabled={saving} onClick={close}>Cancel</button><button type="submit" className="staff-panel-submit" disabled={saving || !options || (!categoryEditor && !typeId)}>{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{saving ? 'Saving…' : editing ? 'Save changes' : categoryEditor ? 'Create category' : 'Create rooms & save details'}</button></footer>
    </form>
  </dialog>;
}
