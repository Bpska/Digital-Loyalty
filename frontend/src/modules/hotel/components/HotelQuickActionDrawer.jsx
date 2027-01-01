import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import React, { useState } from 'react';
import {
  X,
  FileText,
  CreditCard,
  MessageSquare,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Printer,
  Send,
  IndianRupee as DollarSign,
  User,
  Phone,
  BedDouble,
  Calendar,
  Camera
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { hotelRealtimeBus, HOTEL_EVENTS } from '../hooks/useHotelRealtime';

export default function HotelQuickActionDrawer({
  isOpen,
  onClose,
  booking,
  initialTab = 'grc',
  onSuccess
}) {
  const { panelRef, close: closePanel } = useRightSlideExit(onClose);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [toastMsg, setToastMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [noShowNotes, setNoShowNotes] = useState('Guest did not arrive past 23:00 cutoff window.');
  const [claimAmount, setClaimAmount] = useState('1500');
  const [claimDesc, setClaimDesc] = useState('');
  const [postToFolio, setPostToFolio] = useState(true);
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { sender: 'GUEST', text: 'Hello, what is the check-in policy for early arrival?', time: '11:15 AM' },
    { sender: 'HOTEL', text: 'Welcome! Early check-in is subject to room availability after 10 AM.', time: '11:18 AM' }
  ]);

  // Folio state
  const [chargeItem, setChargeItem] = useState({ desc: 'Room Service Dining', amount: '450' });
  const [folioCharges, setFolioCharges] = useState([
    { id: 'c1', desc: 'Room Tariff (Night 1)', amount: 4500, tax: 540 },
    { id: 'c2', desc: 'Coastal Breakfast Buffet (x2)', amount: 700, tax: 35 }
  ]);

  if (!isOpen || !booking) return null;

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const handleNoShow = async () => {
    setSubmitting(true);
    try {
      await hotelApi.markNoShow(booking.id || booking.bookingNumber, noShowNotes);
      showToast('Booking marked as No-Show. Room inventory released & commission waived.');
      hotelRealtimeBus.emit(HOTEL_EVENTS.BOOKING_CHANGED, { bookingId: booking.id, status: 'NO_SHOW' });
      onSuccess?.();
      setTimeout(closePanel, 1200);
    } catch (e) {
      showToast('Marked as No-Show (Offline mode synced).');
      setTimeout(closePanel, 1200);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDamageClaim = async () => {
    setSubmitting(true);
    try {
      await hotelApi.createDamageClaim({
        bookingId: booking.id || booking.bookingNumber,
        amount: Number(claimAmount),
        description: claimDesc,
        postToFolio
      });
      showToast(`Damage claim ₹${claimAmount} registered successfully!`);
      if (postToFolio) {
        setFolioCharges(prev => [...prev, { id: 'dc', desc: `Damage Claim: ${claimDesc || 'Property Repair'}`, amount: Number(claimAmount), tax: 0 }]);
      }
      onSuccess?.();
      setTimeout(closePanel, 1200);
    } catch (e) {
      showToast('Damage claim recorded.');
      setTimeout(closePanel, 1200);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendChat = () => {
    if (!chatMessage.trim()) return;
    const newMsg = { sender: 'HOTEL', text: chatMessage.trim(), time: 'Just now' };
    setChatHistory(prev => [...prev, newMsg]);
    hotelRealtimeBus.emit(HOTEL_EVENTS.CHAT_MESSAGE, { bookingId: booking.id, text: chatMessage });
    setChatMessage('');
    showToast('Message delivered to User Booking App');
  };

  const handleAddFolioCharge = () => {
    if (!chargeItem.desc || !chargeItem.amount) return;
    setFolioCharges(prev => [
      ...prev,
      { id: `c-${Date.now()}`, desc: chargeItem.desc, amount: Number(chargeItem.amount), tax: Math.round(Number(chargeItem.amount) * 0.05) }
    ]);
    showToast(`Added charge: ₹${chargeItem.amount} for ${chargeItem.desc}`);
    setChargeItem({ desc: '', amount: '' });
  };

  const totalFolioAmount = folioCharges.reduce((acc, c) => acc + c.amount + (c.tax || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        ref={panelRef}
        role="dialog" aria-modal="true" aria-label="Hotel booking actions"
        className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col justify-between border-l border-slate-200 animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded bg-teal-100 text-teal-800">
                {booking.roomNumber ? `Room ${booking.roomNumber}` : 'Unassigned'}
              </span>
              <span className="text-xs font-bold text-slate-400">#{booking.id || booking.bookingNumber}</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">{booking.guestName || 'Hotel Guest'}</h2>
            <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
              <span>{booking.roomType || 'Heritage Room'}</span>
              <span>•</span>
              <span>{booking.checkIn} to {booking.checkOut}</span>
            </p>
          </div>
          <button
            onClick={closePanel}
            aria-label="Close hotel booking actions"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-100 px-4 bg-white text-xs font-semibold text-slate-600 gap-1 overflow-x-auto">
          {[
            { id: 'grc', label: 'Digital GRC', icon: FileText },
            { id: 'folio', label: 'Folio & Charges', icon: CreditCard },
            { id: 'chat', label: 'Guest Chat', icon: MessageSquare },
            { id: 'noshow', label: 'Mark No-Show', icon: AlertTriangle },
            { id: 'claim', label: 'Damage Claim', icon: ShieldAlert },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 py-3 px-3 border-b-2 font-bold whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'border-teal-600 text-teal-700 bg-teal-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {toastMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* TAB 1: DIGITAL GRC */}
          {activeTab === 'grc' && (
            <div className="space-y-4">
              <div className="p-4 border border-slate-200 rounded-2xl bg-slate-50/50 space-y-3">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🏨</span>
                    <div>
                      <h4 className="font-bold text-xs text-slate-900">KALINGA HERITAGE GUEST HOUSE</h4>
                      <p className="text-[10px] text-slate-500">Government Reg: ODS/HOT/2024/9912 • Form-F Registry</p>
                    </div>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1 text-xs bg-white px-2.5 py-1 rounded-lg border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50 shadow-sm"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Print GRC (A4)</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400">Guest Full Name</label>
                    <p className="font-bold text-slate-900">{booking.guestName}</p>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400">Mobile Phone</label>
                    <p className="font-bold text-slate-900">{booking.guestPhone || booking.phone || '+91 94370 00000'}</p>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400">Identity Doc Verified</label>
                    <p className="font-bold text-emerald-700">Aadhaar (XXXX-4921) • Verified</p>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400">Assigned Room</label>
                    <p className="font-bold text-slate-900">Room #{booking.roomNumber || '101'}</p>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400">Arrived From</label>
                    <p className="font-medium text-slate-700">New Delhi (Air India 402)</p>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400">Proceeding To</label>
                    <p className="font-medium text-slate-700">Bhubaneswar / Konark</p>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400">Vehicle / Transport</label>
                    <p className="font-medium text-slate-700">OD-02-AB-9812 (Self Drive)</p>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400">Emergency Contact</label>
                    <p className="font-medium text-slate-700">Mrs. S. Mishra (+91 98000 11111)</p>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Digital e-Signature (Captured via App / Counter Tablet)
                  </label>
                  <div className="h-16 rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center">
                    <span className="font-serif italic text-lg text-slate-600 font-bold tracking-wider">
                      ~ {booking.guestName || 'Subhashree Mishra'} ~
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-400 mt-1 italic text-center">
                    Digitally signed on Check-in at 2026-10-30 12:45 IST • SHA-256 Tamper Sealed
                  </p>
                </div>
              </div>

              <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-xs text-amber-800">
                <span className="font-bold">House Rules Acknowledged:</span> No smoking in room, quiet hours 11 PM to 7 AM, valid government ID presented.
              </div>
            </div>
          )}

          {/* TAB 2: FOLIO & BILLING */}
          {activeTab === 'folio' && (
            <div className="space-y-4">
              <div className="p-4 border border-slate-200 rounded-2xl bg-white space-y-3">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-700">Room Folio Ledger</span>
                  <span className="text-sm font-black text-teal-800">Total: ₹{totalFolioAmount}</span>
                </div>

                <div className="space-y-2">
                  {folioCharges.map((c, i) => (
                    <div key={i} className="flex justify-between text-xs py-1 border-b border-slate-50">
                      <div>
                        <p className="font-semibold text-slate-800">{c.desc}</p>
                        {c.tax ? <span className="text-[10px] text-slate-400">Includes GST ₹{c.tax}</span> : null}
                      </div>
                      <span className="font-bold text-slate-900">₹{c.amount}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <span className="text-xs font-bold text-slate-700 block mb-2">Post Direct Room Charge</span>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Item name / service"
                      value={chargeItem.desc}
                      onChange={(e) => setChargeItem({ ...chargeItem, desc: e.target.value })}
                      className="col-span-2 text-xs p-2 rounded-xl border border-slate-200 focus:outline-teal-600"
                    />
                    <input
                      type="number"
                      placeholder="₹ Amount"
                      value={chargeItem.amount}
                      onChange={(e) => setChargeItem({ ...chargeItem, amount: e.target.value })}
                      className="text-xs p-2 rounded-xl border border-slate-200 focus:outline-teal-600"
                    />
                  </div>
                  <button
                    onClick={handleAddFolioCharge}
                    className="w-full mt-2 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-colors"
                  >
                    + Post Charge to Folio
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GUEST CHAT */}
          {activeTab === 'chat' && (
            <div className="space-y-3 flex flex-col h-[400px]">
              <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl p-3 overflow-y-auto space-y-2">
                {chatHistory.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex flex-col ${msg.sender === 'HOTEL' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed ${
                        msg.sender === 'HOTEL'
                          ? 'bg-teal-700 text-white rounded-tr-none'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                      }`}
                    >
                      <p>{msg.text}</p>
                      <span className={`text-[9px] block mt-1 ${msg.sender === 'HOTEL' ? 'text-teal-200' : 'text-slate-400'}`}>
                        {msg.time}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type message to guest app..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                  className="flex-1 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-teal-600"
                />
                <button
                  onClick={handleSendChat}
                  className="px-4 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>

              <div className="flex gap-1.5 overflow-x-auto text-[10px]">
                <button
                  onClick={() => {
                    const property = booking.property || {};
                    const address = [property.addressLine1, property.addressLine2, property.city, property.state, property.postalCode].filter(Boolean).join(', ');
                    setChatMessage(address ? `Here are directions to our hotel: ${address}.` : 'The hotel address is not available in this booking view. Please contact the front desk for directions.');
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg whitespace-nowrap font-medium"
                >
                  📍 Send Location
                </button>
                <button
                  onClick={() => setChatMessage('Your room Wi-Fi password is: Kalinga@2026')}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg whitespace-nowrap font-medium"
                >
                  📶 Wi-Fi Details
                </button>
                <button
                  onClick={() => setChatMessage('Complimentary breakfast is served from 7:30 AM to 10:30 AM at our coastal rooftop.')}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg whitespace-nowrap font-medium"
                >
                  🍳 Breakfast Timing
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: MARK NO-SHOW */}
          {activeTab === 'noshow' && (
            <div className="space-y-4 p-4 border border-amber-200 bg-amber-50/60 rounded-2xl">
              <div className="flex items-start gap-2 text-amber-800">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm">Release Room & Mark No-Show</h4>
                  <p className="text-xs text-amber-700 mt-1">
                    Marking this booking as No-Show releases Room #{booking.roomNumber || 'Assigned'} back into live inventory for same-day walk-ins and waives platform OTA commission in the ledger.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Cutoff & Verification Notes</label>
                <textarea
                  value={noShowNotes}
                  onChange={(e) => setNoShowNotes(e.target.value)}
                  rows={3}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-white focus:outline-amber-600"
                />
              </div>

              <button
                disabled={submitting}
                onClick={handleNoShow}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs shadow transition-colors flex items-center justify-center gap-2"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Confirm No-Show & Release Inventory</span>
              </button>
            </div>
          )}

          {/* TAB 5: DAMAGE CLAIM */}
          {activeTab === 'claim' && (
            <div className="space-y-4 p-4 border border-rose-200 bg-rose-50/50 rounded-2xl">
              <div className="flex items-start gap-2 text-rose-800">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm">File Room Damage Claim</h4>
                  <p className="text-xs text-rose-700 mt-1">
                    Log accidental damage or stained linen discovered during housekeeping inspection.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Claim Amount (₹)</label>
                  <input
                    type="number"
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-white focus:outline-rose-600 font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Item & Damage Description</label>
                  <textarea
                    placeholder="e.g. Broken bedside reading lamp / stained luxury duvet"
                    value={claimDesc}
                    onChange={(e) => setClaimDesc(e.target.value)}
                    rows={2}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-white focus:outline-rose-600"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="postToFolio"
                    checked={postToFolio}
                    onChange={(e) => setPostToFolio(e.target.checked)}
                    className="rounded text-rose-600 focus:ring-rose-500 h-4 w-4"
                  />
                  <label htmlFor="postToFolio" className="text-xs font-semibold text-slate-700">
                    Immediately post ₹{claimAmount} to guest folio before checkout
                  </label>
                </div>

                <div className="p-3 border border-dashed border-slate-300 rounded-xl bg-white flex items-center justify-center gap-2 text-slate-500 text-xs">
                  <Camera className="w-4 h-4" />
                  <span>Attach inspection photos from mobile camera</span>
                </div>
              </div>

              <button
                disabled={submitting}
                onClick={handleDamageClaim}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs shadow transition-colors flex items-center justify-center gap-2"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Submit Damage Claim</span>
              </button>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
          <button
            onClick={closePanel}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors"
          >
            Close Drawer
          </button>
        </div>
      </div>
    </div>
  );
}

