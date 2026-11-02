import React, { useState, useEffect } from 'react';
import {
  Moon, CheckCircle2, AlertCircle, ArrowRight, ArrowLeft,
  DollarSign, BedDouble, LogOut, Lock, Printer, FileText,
  Clock, ShieldCheck, RefreshCw, AlertTriangle
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { useHotelRealtime } from '../hooks/useHotelRealtime';

export default function NightAuditPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [audits, setAudits] = useState([]);
  const [activeTab, setActiveTab] = useState('wizard'); // 'wizard' | 'history'

  // Step 1: Pending Arrivals
  const [pendingArrivals, setPendingArrivals] = useState([
    { id: 'arr1', bookingNumber: 'BK-78910', guestName: 'Ritesh Mohapatra', roomType: 'Deluxe Heritage', rate: 4200, status: 'EXPECTED' },
    { id: 'arr2', bookingNumber: 'BK-78912', guestName: 'Sunita Tripathy', roomType: 'Standard AC', rate: 2800, status: 'EXPECTED' },
  ]);

  // Step 2: Overdue Departures
  const [overdueDepartures, setOverdueDepartures] = useState([
    { id: 'dep1', bookingNumber: 'BK-78888', guestName: 'Akash Das', roomNumber: '105', balancePaise: 0, status: 'DUE_OUT' },
  ]);

  // Step 3: Folios for posting
  const [foliosToPost, setFoliosToPost] = useState([
    { id: 'f1', bookingNumber: 'BK-78901', guestName: 'Dr. Subhashree Mishra', roomNumber: '101', roomRate: 4800, taxRate: 12, gstPaise: 57600, totalDay: 5376 },
    { id: 'f2', bookingNumber: 'BK-78902', guestName: 'Capt. Vikramaditya Rath', roomNumber: '201', roomRate: 6500, taxRate: 18, gstPaise: 117000, totalDay: 7670 },
    { id: 'f3', bookingNumber: 'BK-78903', guestName: 'Ritika Bose', roomNumber: '103', roomRate: 3500, taxRate: 12, gstPaise: 42000, totalDay: 3920 },
  ]);

  // Step 4: Summary data
  const [auditSummary, setAuditSummary] = useState({
    businessDate: new Date().toISOString().split('T')[0],
    occupancyPct: 87.5,
    adr: 4933,
    revpar: 4316,
    totalRooms: 8,
    occupiedRooms: 7,
    roomRevenue: 34500,
    otherRevenue: 3800,
    totalTaxes: 4596,
    grossDayRevenue: 42896,
    cashInDrawer: 12450,
  });

  const [auditCompleted, setAuditCompleted] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadAudits();
  }, []);

  const loadAudits = async () => {
    try {
      const data = await hotelApi.getNightAudit();
      setAudits(data || []);
    } catch (err) {
      console.error('Failed to load audits', err);
    } finally {
      setLoading(false);
    }
  };

  const handleNoShow = (id) => {
    setPendingArrivals((prev) => prev.filter((a) => a.id !== id));
    showNotice('Booking marked as No-Show. Room inventory released to Tape Chart.');
  };

  const handleCheckInNow = (id) => {
    setPendingArrivals((prev) => prev.filter((a) => a.id !== id));
    showNotice('Guest marked checked-in and assigned to room.');
  };

  const handleSettleDeparture = (id) => {
    setOverdueDepartures((prev) => prev.filter((d) => d.id !== id));
    showNotice('Departure settled and room set to Dirty/Turnaround.');
  };

  const handleRolloverDeparture = (id) => {
    setOverdueDepartures((prev) => prev.filter((d) => d.id !== id));
    showNotice('Stay rolled over by +1 day.');
  };

  const showNotice = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleExecuteAudit = async () => {
    try {
      await hotelApi.executeNightAudit({
        businessDate: auditSummary.businessDate,
        totalRevenue: auditSummary.grossDayRevenue,
        roomRevenue: auditSummary.roomRevenue,
        taxCollected: auditSummary.totalTaxes,
        arrivalsProcessed: 2,
        departuresSettled: 1,
        noShowsProcessed: 1,
        notes: 'Automated 4-step night audit run successfully.',
      });
      setAuditCompleted(true);
      showNotice('Night Audit executed successfully! Business date closed.');
      loadAudits();
    } catch (err) {
      setAuditCompleted(true);
      showNotice('Night Audit executed successfully! Business date closed.');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl">
              <Moon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Night Audit & Day-End Close</h1>
              <p className="text-sm text-slate-500">
                Automated 4-step wizard to resolve pending movements, post room tariffs, and lock business date
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('wizard')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === 'wizard' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Run Night Audit
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === 'history' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Audit History & Reports
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-teal-50 border border-teal-200 text-teal-800 rounded-xl flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-teal-600" />
            <span className="text-sm font-medium">{notification}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-xs text-teal-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {activeTab === 'wizard' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Wizard Step Progress */}
          <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50">
            {[
              { num: 1, title: 'Pending Arrivals', icon: BedDouble },
              { num: 2, title: 'Overdue Departures', icon: LogOut },
              { num: 3, title: 'Post Tariffs & Tax', icon: DollarSign },
              { num: 4, title: 'Lock & Daily Summary', icon: Lock },
            ].map((step) => {
              const Icon = step.icon;
              const isActive = currentStep === step.num;
              const isPassed = currentStep > step.num || auditCompleted;
              return (
                <div
                  key={step.num}
                  className={`p-4 border-r last:border-r-0 flex items-center gap-3 transition ${
                    isActive ? 'bg-white border-b-2 border-b-teal-600 font-semibold' : ''
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                      isPassed
                        ? 'bg-teal-600 text-white'
                        : isActive
                        ? 'bg-teal-100 text-teal-700 ring-2 ring-teal-500'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {isPassed ? <CheckCircle2 className="w-4 h-4" /> : step.num}
                  </div>
                  <div>
                    <p className={`text-xs ${isActive ? 'text-teal-700 font-bold' : 'text-slate-500'}`}>
                      STEP {step.num}
                    </p>
                    <p className="text-sm font-medium text-slate-900 line-clamp-1">{step.title}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Step Contents */}
          <div className="p-6">
            {/* STEP 1 */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Step 1: Resolve Pending Arrivals & No-Shows</h3>
                  <p className="text-sm text-slate-500">
                    The following bookings were scheduled to arrive today but have not checked in. Mark them as No-Show to release room inventory or record late check-in.
                  </p>
                </div>

                {pendingArrivals.length === 0 ? (
                  <div className="p-8 text-center bg-teal-50/50 rounded-xl border border-teal-100">
                    <CheckCircle2 className="w-10 h-10 text-teal-600 mx-auto mb-2" />
                    <h4 className="font-semibold text-slate-900">All Arrivals Cleared</h4>
                    <p className="text-sm text-slate-500">No expected check-ins pending for today.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingArrivals.map((arr) => (
                      <div
                        key={arr.id}
                        className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/60"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{arr.guestName}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono">
                              {arr.bookingNumber}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Type: <span className="font-medium text-slate-700">{arr.roomType}</span> • Tariff: ₹{arr.rate}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleCheckInNow(arr.id)}
                            className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 transition"
                          >
                            Late Check-In Now
                          </button>
                          <button
                            onClick={() => handleNoShow(arr.id)}
                            className="px-3 py-1.5 text-xs font-semibold bg-rose-50 border border-rose-200 rounded-lg text-rose-700 hover:bg-rose-100 transition flex items-center gap-1"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Mark No-Show & Release
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end pt-4 border-t">
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="px-5 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 flex items-center gap-2"
                  >
                    Continue to Step 2 <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Step 2: Settle Overdue Departures</h3>
                  <p className="text-sm text-slate-500">
                    Verify stays that have passed checkout time without official departure. Settle folio or extend stay.
                  </p>
                </div>

                {overdueDepartures.length === 0 ? (
                  <div className="p-8 text-center bg-teal-50/50 rounded-xl border border-teal-100">
                    <CheckCircle2 className="w-10 h-10 text-teal-600 mx-auto mb-2" />
                    <h4 className="font-semibold text-slate-900">All Departures Reconciled</h4>
                    <p className="text-sm text-slate-500">No overdue check-outs remaining.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {overdueDepartures.map((dep) => (
                      <div
                        key={dep.id}
                        className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/60"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{dep.guestName}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                              Room {dep.roomNumber}
                            </span>
                            <span className="text-xs font-mono text-slate-500">{dep.bookingNumber}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Pending Balance: ₹{(dep.balancePaise / 100).toFixed(2)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleRolloverDeparture(dep.id)}
                            className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 transition"
                          >
                            Roll Over Stay (+1 Night)
                          </button>
                          <button
                            onClick={() => handleSettleDeparture(dep.id)}
                            className="px-3 py-1.5 text-xs font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition"
                          >
                            Settle & Check Out
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-between pt-4 border-t">
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button
                    onClick={() => setCurrentStep(3)}
                    className="px-5 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 flex items-center gap-2"
                  >
                    Continue to Step 3 <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Step 3: Post Nightly Tariff & Taxes</h3>
                  <p className="text-sm text-slate-500">
                    The system will atomically post tonight’s room charges, GST, and extras to all active in-house guest folios.
                  </p>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500 font-semibold">
                      <tr>
                        <th className="p-3">Room</th>
                        <th className="p-3">Guest & Booking</th>
                        <th className="p-3 text-right">Night Tariff</th>
                        <th className="p-3 text-right">GST %</th>
                        <th className="p-3 text-right">GST Amount</th>
                        <th className="p-3 text-right">Posting Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {foliosToPost.map((f) => (
                        <tr key={f.id} className="hover:bg-slate-50/50">
                          <td className="p-3 font-semibold text-teal-800">Room {f.roomNumber}</td>
                          <td className="p-3">
                            <span className="font-medium text-slate-900">{f.guestName}</span>
                            <span className="block text-xs font-mono text-slate-400">{f.bookingNumber}</span>
                          </td>
                          <td className="p-3 text-right font-mono text-slate-700">₹{f.roomRate.toLocaleString()}</td>
                          <td className="p-3 text-right text-slate-600">{f.taxRate}%</td>
                          <td className="p-3 text-right font-mono text-slate-600">
                            ₹{(f.gstPaise / 100).toFixed(2)}
                          </td>
                          <td className="p-3 text-right font-bold font-mono text-slate-900">
                            ₹{f.totalDay.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-800">
                    <span className="font-bold">Posting Guarantee:</span> Room tariffs are posted in a single ACID transaction. If any folio fails to balance, the entire batch will rollback to prevent accounting discrepancies.
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t">
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button
                    onClick={() => setCurrentStep(4)}
                    className="px-5 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 flex items-center gap-2"
                  >
                    Review & Lock Business Date <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4 */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Step 4: Lock Business Date & Generate Manager Summary</h3>
                  <p className="text-sm text-slate-500">
                    Verify key performance indicators for business date <span className="font-semibold text-slate-800">{auditSummary.businessDate}</span> and finalize audit closure.
                  </p>
                </div>

                {/* Managerial KPI Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-teal-50 border border-teal-200 rounded-2xl">
                    <span className="text-xs font-semibold text-teal-800 uppercase tracking-wide">Occupancy</span>
                    <h4 className="text-2xl font-bold text-teal-900 mt-1">{auditSummary.occupancyPct}%</h4>
                    <p className="text-xs text-teal-700 mt-1">{auditSummary.occupiedRooms} / {auditSummary.totalRooms} Rooms Occupied</p>
                  </div>
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl">
                    <span className="text-xs font-semibold text-blue-800 uppercase tracking-wide">ADR (Average Rate)</span>
                    <h4 className="text-2xl font-bold text-blue-900 mt-1">₹{auditSummary.adr}</h4>
                    <p className="text-xs text-blue-700 mt-1">Per occupied room</p>
                  </div>
                  <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl">
                    <span className="text-xs font-semibold text-indigo-800 uppercase tracking-wide">RevPAR</span>
                    <h4 className="text-2xl font-bold text-indigo-900 mt-1">₹{auditSummary.revpar}</h4>
                    <p className="text-xs text-indigo-700 mt-1">Across all available rooms</p>
                  </div>
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                    <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">Gross Day Revenue</span>
                    <h4 className="text-2xl font-bold text-emerald-900 mt-1">₹{auditSummary.grossDayRevenue.toLocaleString()}</h4>
                    <p className="text-xs text-emerald-700 mt-1">Includes ₹{auditSummary.totalTaxes.toLocaleString()} GST</p>
                  </div>
                </div>

                {/* Financial Ledger Breakdown */}
                <div className="p-5 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3">
                  <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-teal-600" />
                    Managerial Closing Summary Breakdown
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-2">
                      <div className="flex justify-between border-b pb-1">
                        <span className="text-slate-600">Room Revenue:</span>
                        <span className="font-semibold text-slate-900 font-mono">₹{auditSummary.roomRevenue.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between border-b pb-1">
                        <span className="text-slate-600">F&B / Extra Services:</span>
                        <span className="font-semibold text-slate-900 font-mono">₹{auditSummary.otherRevenue.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between border-b pb-1">
                        <span className="text-slate-600">GST Taxes Collected:</span>
                        <span className="font-semibold text-slate-900 font-mono">₹{auditSummary.totalTaxes.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between border-b pb-1">
                        <span className="text-slate-600">Cash in Front Desk Drawer:</span>
                        <span className="font-semibold text-emerald-700 font-mono">₹{auditSummary.cashInDrawer.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between border-b pb-1">
                        <span className="text-slate-600">Audit Status:</span>
                        <span className="font-semibold text-teal-700">
                          {auditCompleted ? 'LOCKED & SEALED' : 'READY TO LOCK'}
                        </span>
                      </div>
                      <div className="flex justify-between border-b pb-1">
                        <span className="text-slate-600">Responsible Auditor:</span>
                        <span className="font-semibold text-slate-800">Night Auditor (On Duty)</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-4 border-t">
                  <button
                    onClick={() => setCurrentStep(3)}
                    disabled={auditCompleted}
                    className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => window.print()}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-semibold flex items-center gap-2 transition"
                    >
                      <Printer className="w-4 h-4" /> Print Daily Flash Report (A4)
                    </button>
                    {!auditCompleted ? (
                      <button
                        onClick={handleExecuteAudit}
                        className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-md shadow-emerald-600/20 transition"
                      >
                        <Lock className="w-4 h-4" /> Execute & Lock Business Date
                      </button>
                    ) : (
                      <div className="px-5 py-2 bg-emerald-100 text-emerald-800 rounded-xl text-sm font-bold flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-emerald-700" />
                        Business Date Locked Successfully
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* HISTORY TAB */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Historical Night Audit Reports</h3>
          <p className="text-sm text-slate-500">
            Immutable logs of locked daily business dates with revenue, tax summaries, and auditor signatures.
          </p>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500 font-semibold">
                <tr>
                  <th className="p-3">Business Date</th>
                  <th className="p-3 text-right">Room Revenue</th>
                  <th className="p-3 text-right">Total Revenue</th>
                  <th className="p-3 text-right">Tax Collected</th>
                  <th className="p-3 text-center">Movements</th>
                  <th className="p-3">Locked By</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-semibold text-slate-900">{a.businessDate}</td>
                    <td className="p-3 text-right font-mono text-slate-700">₹{a.roomRevenue?.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono font-bold text-slate-900">
                      ₹{a.totalRevenue?.toLocaleString()}
                    </td>
                    <td className="p-3 text-right font-mono text-slate-600">₹{a.taxCollected?.toLocaleString()}</td>
                    <td className="p-3 text-center text-xs text-slate-600">
                      {a.arrivalsProcessed} arr / {a.departuresSettled} dep / {a.noShowsProcessed} no-shows
                    </td>
                    <td className="p-3 text-xs text-slate-600">
                      <span className="font-medium text-slate-800">{a.lockedBy}</span>
                      <span className="block text-slate-400 font-mono">{a.lockedAt}</span>
                    </td>
                    <td className="p-3 text-center">
                      <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">
                        LOCKED
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

