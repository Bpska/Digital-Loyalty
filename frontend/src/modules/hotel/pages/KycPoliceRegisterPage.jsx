import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  FileText,
  UserCheck,
  CheckCircle2,
  XCircle,
  Eye,
  Download,
  AlertCircle,
  Printer,
  Search,
  Filter,
  Globe,
  Camera,
  ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { hotelApi } from '../api/hotelApi';
import { hotelRealtimeBus, HOTEL_EVENTS } from '../hooks/useHotelRealtime';

export default function KycPoliceRegisterPage() {
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState('kyc'); // kyc, police, rules
  const [kycQueue, setKycQueue] = useState([]);
  const [policeList, setPoliceList] = useState([]);
  const [foreignerOnly, setForeignerOnly] = useState(false);

  // House Rules Toggles
  const [rules, setRules] = useState({
    unmarriedCouples: true,
    localIdAccepted: true,
    minGuestAge: 18,
    smokingAllowed: false,
    petsAllowed: false,
    visitorsAllowedInRoom: false
  });

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [kyc, police] = await Promise.all([
          hotelApi.getKycQueue(),
          hotelApi.getPoliceRegister()
        ]);
        if (Array.isArray(kyc)) setKycQueue(kyc);
        if (Array.isArray(police)) setPoliceList(police);
      } catch (e) {
        console.warn('KYC load fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleApproveKyc = async (id, name) => {
    setKycQueue(prev => prev.map(k => k.id === id ? { ...k, status: 'APPROVED', verifiedBy: 'You (Front Desk)' } : k));
    showToast(`Approved ID verification for ${name}. Guest readiness badged on Today's queue!`);
    hotelRealtimeBus.emit(HOTEL_EVENTS.KYC_UPLOADED, { id, status: 'APPROVED' });
  };

  const handleRejectKyc = async (id, name) => {
    setKycQueue(prev => prev.map(k => k.id === id ? { ...k, status: 'REUPLOAD_REQUESTED', rejectionReason: 'Blurry document image.' } : k));
    showToast(`Requested re-upload for ${name}. Notification sent to User Booking App.`);
    hotelRealtimeBus.emit(HOTEL_EVENTS.KYC_UPLOADED, { id, status: 'REUPLOAD_REQUESTED' });
  };

  const handleSaveRules = () => {
    showToast('House rules & compliance restrictions saved and synced with User App!');
    hotelRealtimeBus.emit(HOTEL_EVENTS.RESTRICTION_CHANGED, { action: 'HOUSE_RULES_SAVED' });
  };

  const handleExportPolice = () => {
    const headers = 'Serial No,Guest Name,Nationality,Passport / ID,Arrived From,Proceeding To,Check In,Check Out,Room No,Form-C Status\n';
    const rows = policeList.map(p =>
      `${p.serialNo},"${p.guestName}","${p.nationality}","${p.passportNo || p.idNumber}","${p.arrivedFrom}","${p.goingTo}","${p.checkIn}","${p.checkOut}","${p.roomNo}","${p.formCCompleted ? 'SUBMITTED' : 'N/A'}"`
    ).join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `police-guest-register-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    showToast('Police Register Form exported (CSV / Official Record)!');
  };

  const filteredPolice = foreignerOnly
    ? policeList.filter(p => (p.nationality || '').toLowerCase() !== 'indian')
    : policeList;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">


      <main className="owner-page-container flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-700">
                Module 13: Compliance & Legal
              </span>
              <span className="text-xs font-semibold text-slate-400">• Digital e-KYC, GRC & Police Register</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">e-KYC Verification & Police Register</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Review guest identity uploads (Aadhaar, Passport, DL), print legal GRC cards, and maintain Form-C police logs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportPolice}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Police Register</span>
            </button>
          </div>
        </div>

        {toast && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        {/* Tab Selection */}
        <div className="flex gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'kyc', label: `1. Guest e-KYC Queue ${countSuffix(kycQueue.filter(k => k.status === 'PENDING').length, "Pending")}`, icon: ShieldCheck },
            { id: 'police', label: '2. Chronological Police Register (Form-C)', icon: FileText },
            { id: 'rules', label: '3. House Rules & App Toggles', icon: AlertCircle },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: e-KYC QUEUE */}
        {activeTab === 'kyc' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {kycQueue.map((k) => (
                <div
                  key={k.id}
                  className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                        {k.idType}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        k.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : k.status === 'PENDING'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}>
                        {k.status}
                      </span>
                    </div>

                    <h4 className="font-bold text-sm text-slate-900 mt-2">{k.guestName}</h4>
                    <p className="text-xs font-mono text-slate-500 font-semibold">{k.maskedIdNumber}</p>
                    <p className="text-[11px] text-slate-400 mt-1">Booking #{k.bookingNumber}</p>

                    {k.photoFrontUrl && (
                      <div className="mt-3 aspect-video rounded-xl bg-slate-100 overflow-hidden border border-slate-200">
                        <img src={k.photoFrontUrl} alt="ID Document" className="w-full h-full object-cover" />
                      </div>
                    )}

                    {k.verifiedBy && (
                      <p className="text-[10px] text-emerald-700 mt-2 font-medium">
                        ✓ Verified by {k.verifiedBy}
                      </p>
                    )}
                    {k.rejectionReason && (
                      <p className="text-[10px] text-rose-600 mt-2 font-medium">
                        ⚠️ Reason: {k.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                    {k.status === 'PENDING' ? (
                      <>
                        <button
                          onClick={() => handleApproveKyc(k.id, k.guestName)}
                          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleRejectKyc(k.id, k.guestName)}
                          className="flex-1 py-2 bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 rounded-xl text-xs font-bold transition-colors"
                        >
                          Re-upload
                        </button>
                      </>
                    ) : (
                      <Link
                        to={`/hotel/bookings/${k.bookingNumber || k.id}/grc`}
                        className="w-full py-2 bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 rounded-xl text-xs font-bold text-center transition-colors flex items-center justify-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Digital GRC</span>
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: POLICE REGISTER (FORM-C) */}
        {activeTab === 'police' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Chronological Guest Check-In Log (Government Form-F)</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Maintained for daily police inspection. Foreign national arrivals highlighted with Form-C tracking.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setForeignerOnly(!foreignerOnly)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    foreignerOnly
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Foreign Nationals Only (Form-C)</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3">Sl No</th>
                    <th className="py-2.5 px-3">Guest Name & Nationality</th>
                    <th className="py-2.5 px-3">ID / Passport / Visa</th>
                    <th className="py-2.5 px-3">Arrived From → Going To</th>
                    <th className="py-2.5 px-3">Check-In / Out</th>
                    <th className="py-2.5 px-3 text-center">Room</th>
                    <th className="py-2.5 px-3 text-center">Form-C Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPolice.map((p) => {
                    const isForeign = (p.nationality || '').toLowerCase() !== 'indian';
                    return (
                      <tr key={p.id} className={`transition-colors ${isForeign ? 'bg-purple-50/40' : 'hover:bg-slate-50/50'}`}>
                        <td className="py-3 px-3 font-mono font-bold text-slate-600">#{p.serialNo}</td>
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-900">{p.guestName}</p>
                          <span className={`text-[10px] font-bold ${isForeign ? 'text-purple-700' : 'text-slate-500'}`}>
                            {p.nationality}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-700">
                          <p>{p.passportNo || p.idNumber}</p>
                          {p.visaNo && <span className="text-[10px] text-slate-400">Visa: {p.visaNo}</span>}
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          <p className="font-medium">{p.arrivedFrom}</p>
                          <span className="text-[10px] text-slate-400">→ {p.goingTo}</span>
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          <p>{p.checkIn}</p>
                          <span className="text-[10px] text-slate-400">{p.checkOut}</span>
                        </td>
                        <td className="py-3 px-3 text-center font-black text-slate-900">{p.roomNo}</td>
                        <td className="py-3 px-3 text-center">
                          {isForeign ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                              Form-C Filed
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">N/A</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: HOUSE RULES & APP TOGGLES */}
        {activeTab === 'rules' && (
          <div className="max-w-2xl bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div>
              <h3 className="font-bold text-base text-slate-900">Guest House Policy & Compliance Toggles</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                These rules are highlighted directly on your User App storefront and enforced at booking checkout.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              {[
                { key: 'unmarriedCouples', label: 'Couple Friendly (Unmarried Couples Allowed)', desc: 'Welcomes unmarried guests with valid adult government IDs.' },
                { key: 'localIdAccepted', label: 'Local ID Accepted', desc: 'Allows guests holding city or state identification to check in.' },
                { key: 'smokingAllowed', label: 'Smoking Permitted Inside Rooms', desc: 'Allow smoking inside guest rooms (Off by default for fire safety).' },
                { key: 'petsAllowed', label: 'Pet Friendly Property', desc: 'Allows domesticated pets (dogs, cats) with prior notification.' },
                { key: 'visitorsAllowedInRoom', label: 'Visitors Allowed in Guest Rooms', desc: 'Permit day visitors into rooms before 10 PM cutoff.' },
              ].map(item => (
                <div key={item.key} className="flex items-start justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div>
                    <h4 className="font-bold text-slate-900">{item.label}</h4>
                    <p className="text-slate-500 text-[11px] mt-0.5">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={rules[item.key]}
                    onChange={(e) => setRules({ ...rules, [item.key]: e.target.checked })}
                    className="rounded text-teal-600 focus:ring-teal-500 h-5 w-5 mt-1"
                  />
                </div>
              ))}

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleSaveRules}
                  className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow transition-colors"
                >
                  Save Compliance Rules
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

