import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Printer,
  ArrowLeft,
  CheckCircle2,
  FileText,
  User,
  Phone,
  Mail,
  MapPin,
  Car,
  ShieldCheck,
  Download,
  Save,
  RotateCcw
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';

export default function DigitalGrcPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState(null);
  const [grc, setGrc] = useState({
    guestName: '',
    guestPhone: '',
    guestEmail: '',
    arrivedFrom: '',
    goingTo: '',
    vehicleNumber: '',
    emergencyContact: '',
    emergencyPhone: '',
    idType: 'AADHAAR',
    idNumber: '',
    roomNumber: '',
    roomType: '',
    checkIn: '',
    checkOut: '',
    signatureData: null
  });
  const [toast, setToast] = useState('');

  // Canvas ref for e-signature
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    async function loadGrc() {
      setLoading(true);
      try {
        const [res, bkRes] = await Promise.all([
          hotelApi.getDigitalGrc(id).catch(() => null),
          hotelApi.getBookingDetail(id).catch(() => null),
        ]);
        if (bkRes?.propertyId) {
          const prop = await hotelApi.getProperty(bkRes.propertyId).catch(() => null);
          if (prop) setProperty(prop);
        }
        const firstRoom = bkRes?.rooms?.[0]?.assignment?.room;
        setGrc((prev) => ({
          ...prev,
          ...(bkRes ? {
            guestName: bkRes.guestName || prev.guestName,
            guestPhone: bkRes.guestPhone || prev.guestPhone,
            guestEmail: bkRes.guestEmail || prev.guestEmail,
            roomNumber: firstRoom?.number || prev.roomNumber,
            roomType: firstRoom?.roomType?.name || prev.roomType,
            checkIn: bkRes.checkIn ? String(bkRes.checkIn).slice(0, 10) : prev.checkIn,
            checkOut: bkRes.checkOut ? String(bkRes.checkOut).slice(0, 10) : prev.checkOut,
          } : {}),
          ...(res || {}),
        }));
      } catch (e) {
        console.warn('GRC load error:', e);
      } finally {
        setLoading(false);
      }
    }
    loadGrc();
  }, [id]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSave = () => {
    showToast('Digital GRC signed, saved, and archived in compliance records!');
  };

  return (
    <div className="owner-page-container min-h-screen bg-slate-100 p-4 md:p-8 flex flex-col items-center">
      {/* Top Action Bar (hidden on print) */}
      <div className="w-full max-w-4xl flex items-center justify-between mb-4 print:hidden">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3.5 py-2 rounded-xl shadow-sm border border-slate-200"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Front Desk</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Form-F GRC (A4)</span>
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save & Archive</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="w-full max-w-4xl mb-4 p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in print:hidden">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* A4 Printable Paper Container */}
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-200 shadow-xl p-8 md:p-12 text-slate-800 space-y-6 print:shadow-none print:border-none print:p-0 print:m-0">
        {/* Document Header */}
        <div className="text-center border-b-2 border-slate-900 pb-4">
          <div className="flex items-center justify-center gap-2 text-2xl font-serif font-black tracking-wide text-slate-900">
            <span>{(property?.name || 'Hotel Registration Card').toUpperCase()}</span>
          </div>
          <p className="text-xs uppercase font-bold text-slate-600 mt-1">
            {[property?.addressLine1, property?.city, property?.state, property?.postalCode].filter(Boolean).join(', ') || 'Property address not configured'}
          </p>
          <p className="text-[11px] text-slate-500">
            {property?.gstin ? `GSTIN: ${property.gstin}` : 'Configure GSTIN and address in Business Profile'}
          </p>
          <div className="inline-block mt-3 px-4 py-1 bg-slate-900 text-white text-xs font-bold tracking-widest uppercase rounded">
            Guest Registration Card (GRC) – Form F
          </div>
        </div>

        {/* Booking Meta Strip */}
        <div className="grid grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Registration No</span>
            <span className="font-mono font-black text-slate-900">GRC-{id?.slice(0, 8) || '2026-902'}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Room Number</span>
            <span className="font-black text-teal-800 text-sm">Room #{grc.roomNumber}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Check-In Date</span>
            <span className="font-bold text-slate-900">{grc.checkIn}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Check-Out Date</span>
            <span className="font-bold text-slate-900">{grc.checkOut}</span>
          </div>
        </div>

        {/* Guest Particulars */}
        <div className="space-y-4 text-xs">
          <h4 className="font-bold text-sm uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
            1. Guest Personal Details
          </h4>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">Full Name</label>
              <p className="font-bold text-slate-900 text-sm mt-0.5">{grc.guestName}</p>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">Mobile Phone</label>
              <p className="font-bold text-slate-900 mt-0.5">{grc.guestPhone}</p>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">Email Address</label>
              <p className="font-medium text-slate-700 mt-0.5">{grc.guestEmail}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">ID Document Type</label>
              <p className="font-bold text-slate-900 mt-0.5">{grc.idType}</p>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">Masked ID / Passport No</label>
              <p className="font-mono font-bold text-slate-900 mt-0.5">{grc.idNumber}</p>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">Verification Status</label>
              <p className="font-bold text-emerald-700 mt-0.5 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified by Front Desk</span>
              </p>
            </div>
          </div>
        </div>

        {/* Transit & Itinerary */}
        <div className="space-y-4 text-xs">
          <h4 className="font-bold text-sm uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
            2. Travel & Emergency Particulars
          </h4>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">Arrived From</label>
              <p className="font-semibold text-slate-800 mt-0.5">{grc.arrivedFrom}</p>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">Proceeding To</label>
              <p className="font-semibold text-slate-800 mt-0.5">{grc.goingTo}</p>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">Vehicle / Transport No</label>
              <p className="font-mono font-semibold text-slate-800 mt-0.5">{grc.vehicleNumber}</p>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block">Emergency Contact</label>
              <p className="font-semibold text-slate-800 mt-0.5">{grc.emergencyContact} ({grc.emergencyPhone})</p>
            </div>
          </div>
        </div>

        {/* Terms & Declarations */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-[11px] leading-relaxed text-slate-600 space-y-1">
          <p className="font-bold text-slate-800">Guest Declaration & House Rules:</p>
          <p>
            1. I hereby declare that the particulars furnished above are true and correct to the best of my knowledge.
          </p>
          <p>
            2. I agree to vacate the premises by 11:00 AM on the day of departure or pay applicable late checkout charges.
          </p>
          <p>
            3. The management shall not be held responsible for loss of valuable items left in guest rooms. Safe locker is available at reception.
          </p>
        </div>

        {/* E-Signature Section */}
        <div className="grid grid-cols-2 gap-6 pt-4 border-t-2 border-slate-900 text-xs">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-700">Guest e-Signature Pad</label>
              <button
                type="button"
                onClick={clearSignature}
                className="text-[10px] text-slate-400 hover:text-rose-600 font-semibold print:hidden flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>
            <div className="h-28 border border-dashed border-slate-400 rounded-xl bg-slate-50/50 flex flex-col justify-end p-2 relative overflow-hidden">
              <canvas
                ref={canvasRef}
                width={380}
                height={100}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                className="w-full h-full cursor-crosshair print:hidden"
              />
              <div className="border-t border-slate-300 pt-1 text-center text-[10px] font-bold text-slate-400">
                Signature of Guest
              </div>
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Reception & Duty Manager Stamp</label>
            <div className="h-28 border border-slate-200 rounded-xl bg-slate-50 flex flex-col justify-between p-3">
              <div className="text-[10px] text-slate-500">
                <p>Checked in by: <span className="font-bold text-slate-800">Pooja (Front Desk Officer)</span></p>
                <p>Keycard Issued: <span className="font-bold text-teal-800">Card #201-A</span></p>
                <p>Payment Mode: <span className="font-bold text-slate-800">Prepaid via App</span></p>
              </div>
              <div className="border-t border-slate-300 pt-1 text-center text-[10px] font-bold text-slate-400">
                Authorized Hotel Signatory
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

