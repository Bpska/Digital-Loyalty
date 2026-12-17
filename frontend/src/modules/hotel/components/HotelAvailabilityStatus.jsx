import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { safeErrorMessage } from '@/core/api/apiError';
import { hotelApi } from '../api/hotelApi';
import './hotelPanelTypography.css';

export default function HotelAvailabilityStatus({ propertyId, canManage, detailed = false, revision }) {
  const [saved, setSaved] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);
  const readVersion = useRef(0);

  useEffect(() => {
    let active = true;
    const version = ++readVersion.current;
    hotelApi.getAvailabilityStatus(propertyId, detailed).then(result => {
      if (!active || version !== readVersion.current) return;
      setSaved(result?.data ?? result);
      setError('');
    }).catch(err => {
      if (active && version === readVersion.current) setError(safeErrorMessage(err, 'Could not load hotel availability.'));
    });
    return () => { active = false; };
  }, [propertyId, detailed, revision, retry]);

  async function toggle() {
    if (!saved || pending) return;
    setPending(true);
    readVersion.current += 1;
    setError('');
    setNotice('');
    try {
      const result = await hotelApi.updateAvailabilityStatus(propertyId, !saved.manualRoomsFull);
      readVersion.current += 1;
      const updated = result?.data ?? result;
      setSaved(updated);
      setNotice(updated.manualRoomsFull ? 'Online room sales paused.' : 'Online room sales reopened.');
    } catch (err) {
      setError(safeErrorMessage(err, 'Could not save hotel availability.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-label="Hotel availability" className={`rounded-xl border border-[#3D1C00] bg-[#1A1A1A] text-white ${detailed ? 'space-y-3 p-4' : 'px-3 py-2'}`}>
      {detailed && <h2 className="hotel-panel-serif text-lg font-semibold">Room availability</h2>}
      {saved ? (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="text-[#F59820]">{saved.soldOut ? 'SOLD OUT' : 'AVAILABLE'}</span>
            <span>{saved.manualRoomsFull ? 'Manual override on' : saved.soldOut ? 'No rooms available today' : 'Rooms open'}</span>
            {canManage && (
              <button type="button" onClick={toggle} disabled={pending} className="rounded-lg bg-[#E8760A] px-2.5 py-1.5 font-bold text-[#0D0D0D] disabled:opacity-60">
                {pending ? 'Saving…' : saved.manualRoomsFull ? 'Set Rooms Open' : 'Set Rooms Full'}
              </button>
            )}
          </div>
          {detailed && (
            <>
              <dl className="grid grid-cols-3 gap-2 text-xs">
                <div><dt>Total Rooms</dt><dd className="text-lg font-bold">{saved.totalRooms}</dd></div>
                <div><dt>Booked Rooms</dt><dd className="text-lg font-bold">{saved.bookedRooms}</dd></div>
                <div><dt>Available Rooms</dt><dd className="text-lg font-bold">{saved.availableRooms}</dd></div>
              </dl>
              <div className="flex flex-wrap gap-3 text-sm font-semibold text-[#F59820]">
                <Link to="/hotel/front-desk">Book a Room</Link>
                <Link to="/hotel/bookings">Find a booking to free a room</Link>
              </div>
              {saved.overview && (
                <div className="border-t border-[#3D1C00] pt-3">
                  <h3 className="hotel-panel-serif mb-2 text-base font-semibold">Quick Overview</h3>
                  <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
                    {[
                      ['Room Types', saved.overview.totalRoomTypes],
                      ['Active Offers', saved.overview.activeOffers],
                      ['Total Bookings', saved.overview.totalBookings],
                      ['Pending Bookings', saved.overview.pendingBookings],
                      ['Confirmed Bookings', saved.overview.confirmedBookings],
                    ].map(([label, value]) => (
                      <div key={label}><dt>{label}</dt><dd className="text-lg font-bold">{value}</dd></div>
                    ))}
                  </dl>
                </div>
              )}
            </>
          )}
        </>
      ) : !error ? <p role="status" className="text-xs">Loading room availability…</p> : null}
      {notice && <p role="status" className="mt-1 text-xs">{notice}</p>}
      {error && <p role="alert" className="mt-1 text-xs text-orange-200">{error} <button type="button" onClick={() => setRetry(value => value + 1)} className="underline">Refresh</button></p>}
    </section>
  );
}
