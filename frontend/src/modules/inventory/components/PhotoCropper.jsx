import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';

/**
 * Lets the owner drag and zoom a photo inside a fixed frame before it is uploaded.
 * The frame has the output's shape, so what is shown is exactly what is saved.
 */
export default function PhotoCropper({ file, output, position, total, onDone, onSkip, onCancel }) {
  const [image, setImage] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ x: 0, y: 0 });
  const [error, setError] = useState('');
  const frame = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    let current = true; // a replaced photo must not report its own cancelled load
    img.onload = () => { if (!current) return; setImage(img); setZoom(1); setCenter({ x: img.naturalWidth / 2, y: img.naturalHeight / 2 }); };
    img.onerror = () => { if (current) setError('That file is not a supported image.'); };
    setImage(null); setError('');
    img.src = url;
    return () => { current = false; URL.revokeObjectURL(url); };
  }, [file]);

  // Escape closes only the cropper, not the item form behind it.
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') { event.stopPropagation(); event.preventDefault(); onCancel(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel]);

  // The part of the original photo inside the frame, in the photo's own pixels.
  const ratio = output.width / output.height;
  const size = (level) => {
    const width = Math.min(image.naturalWidth, image.naturalHeight * ratio) / level;
    return { width, height: width / ratio };
  };
  const keepInside = (point, level) => {
    const { width, height } = size(level);
    const clamp = (value, half, full) => Math.min(Math.max(value, half), full - half);
    return { x: clamp(point.x, width / 2, image.naturalWidth), y: clamp(point.y, height / 2, image.naturalHeight) };
  };
  const view = image ? size(zoom) : null;

  const move = (dx, dy) => {
    const scale = view.width / frame.current.clientWidth;
    setCenter((current) => keepInside({ x: current.x - dx * scale, y: current.y - dy * scale }, zoom));
  };
  const changeZoom = (level) => { setZoom(level); setCenter((current) => keepInside(current, level)); };
  const onPointerDown = (event) => { drag.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture?.(event.pointerId); };
  const onPointerMove = (event) => {
    if (!drag.current) return;
    move(event.clientX - drag.current.x, event.clientY - drag.current.y);
    drag.current = { x: event.clientX, y: event.clientY };
  };
  const onKeyDown = (event) => {
    const step = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[event.key];
    if (step) { event.preventDefault(); move(...step); }
  };

  const apply = () => {
    const canvas = document.createElement('canvas');
    canvas.width = output.width;
    canvas.height = output.height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, output.width, output.height);
    ctx.drawImage(image, center.x - view.width / 2, center.y - view.height / 2, view.width, view.height, 0, 0, output.width, output.height);
    onDone(canvas.toDataURL('image/jpeg', 0.85));
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Adjust photo" className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/70 p-4">
      <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-4 text-slate-900 shadow-2xl">
        <h3 className="text-base font-bold">Adjust photo {total > 1 ? `${position} of ${total}` : ''}</h3>
        <p className="text-sm text-slate-500">Drag to move it and zoom to fit. Only what is inside the frame is saved.</p>
        <div
          ref={frame}
          tabIndex={0}
          aria-label="Photo position. Use the arrow keys to move it."
          onPointerDown={image ? onPointerDown : undefined}
          onPointerMove={onPointerMove}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
          onKeyDown={image ? onKeyDown : undefined}
          className="relative w-full overflow-hidden rounded-xl bg-slate-100 cursor-move select-none"
          style={{ aspectRatio: `${output.width} / ${output.height}`, touchAction: 'none' }}
        >
          {image && (
            <img
              src={image.src}
              alt="Photo being cropped"
              draggable={false}
              style={{
                position: 'absolute',
                maxWidth: 'none',
                width: `${(image.naturalWidth / view.width) * 100}%`,
                left: `${(-(center.x - view.width / 2) / view.width) * 100}%`,
                top: `${(-(center.y - view.height / 2) / view.height) * 100}%`,
              }}
            />
          )}
          {/* Thirds guide, to help place the dish. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }, (_, i) => <span key={i} className="border border-white/30" />)}
          </div>
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>}
        <div className="flex items-center gap-2">
          <ZoomOut className="w-4 h-4 text-slate-500" />
          <input type="range" aria-label="Zoom" min="1" max="4" step="0.01" value={zoom} disabled={!image} onChange={(event) => changeZoom(Number(event.target.value))} className="flex-1" />
          <ZoomIn className="w-4 h-4 text-slate-500" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
          {total > 1 && <button type="button" onClick={onSkip} className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600">Skip</button>}
          <button type="button" onClick={apply} disabled={!image} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Use photo</button>
        </div>
      </div>
    </div>
  );
}
