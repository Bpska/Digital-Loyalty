import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useState, useEffect } from 'react';
import {
  Wrench, Plus, CheckCircle2, AlertTriangle, ShieldAlert,
  Search, Package, Calendar, Clock, ArrowRight, UserCheck
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';

const SEVERITY_COLORS = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-blue-50 text-blue-700 border-blue-200',
  HIGH: 'bg-amber-50 text-amber-700 border-amber-200',
  EMERGENCY: 'bg-rose-50 text-rose-700 border-rose-200 font-bold animate-pulse',
};

const STATUS_COLORS = {
  OPEN: 'bg-amber-100 text-amber-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
  RESOLVED: 'bg-emerald-100 text-emerald-800',
  CLOSED: 'bg-slate-100 text-slate-600',
};

export default function HotelMaintenancePage() {
  const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' | 'lost_found'
  const [tickets, setTickets] = useState([]);
  const [lostFoundItems, setLostFoundItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // New ticket modal
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    roomNumber: '104',
    issueDescription: '',
    severity: 'MEDIUM',
    isOutOfOrder: false,
    oooStartDate: '',
    oooEndDate: '',
  });

  // New lost & found modal
  const [showLfModal, setShowLfModal] = useState(false);
  const [lfForm, setLfForm] = useState({
    roomNumber: '101',
    itemName: '',
    locationFound: 'Bedside Table',
    foundBy: 'Housekeeping',
  });

  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [tData, lfData] = await Promise.all([
        hotelApi.getMaintenance(),
        hotelApi.getLostFound(),
      ]);
      setTickets(tData || []);
      setLostFoundItems(lfData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      await hotelApi.createMaintenance(ticketForm);
      setTickets((prev) => [
        {
          id: 'mt-' + Date.now(),
          ...ticketForm,
          status: 'OPEN',
          reportedBy: 'Front Desk',
        },
        ...prev,
      ]);
      setShowTicketModal(false);
      setTicketForm({
        roomNumber: '104',
        issueDescription: '',
        severity: 'MEDIUM',
        isOutOfOrder: false,
        oooStartDate: '',
        oooEndDate: '',
      });
      showNotice(
        ticketForm.isOutOfOrder
          ? `Maintenance ticket created and Room ${ticketForm.roomNumber} blocked as Out-of-Order across channels!`
          : `Maintenance ticket created for Room ${ticketForm.roomNumber}.`
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolveTicket = async (id, roomNum) => {
    try {
      await hotelApi.updateMaintenance(id, { status: 'RESOLVED', isOutOfOrder: false });
      setTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: 'RESOLVED', isOutOfOrder: false } : t))
      );
      showNotice(`Ticket marked Resolved! Room ${roomNum} restored to Active inventory.`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateLostFound = async (e) => {
    e.preventDefault();
    try {
      await hotelApi.createLostFound(lfForm);
      setLostFoundItems((prev) => [
        {
          id: 'lf-' + Date.now(),
          ...lfForm,
          status: 'FOUND',
          guestName: null,
          guestPhone: null,
        },
        ...prev,
      ]);
      setShowLfModal(false);
      setLfForm({
        roomNumber: '101',
        itemName: '',
        locationFound: 'Bedside Table',
        foundBy: 'Housekeeping',
      });
      showNotice('Lost item cataloged into register successfully!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleClaimLostFound = (id, itemName) => {
    const guestName = prompt(`Enter Guest Name claiming "${itemName}":`, 'Capt. Vikramaditya Rath');
    if (!guestName) return;
    setLostFoundItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'CLAIMED',
              guestName,
              claimedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
            }
          : item
      )
    );
    showNotice(`Item handover recorded to guest ${guestName}.`);
  };

  return (
    <div className="owner-page-container p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl">
            <Wrench className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Maintenance, Out-of-Order & Lost Items</h1>
            <p className="text-sm text-slate-500">
              Manage room repairs, auto-block OOO dates from inventory, and register Lost & Found items
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'tickets' ? (
            <button
              onClick={() => setShowTicketModal(true)}
              className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Raise Repair Ticket
            </button>
          ) : (
            <button
              onClick={() => setShowLfModal(true)}
              className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Log Found Item
            </button>
          )}
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-teal-50 border border-teal-200 text-teal-800 rounded-xl flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-teal-600" />
          <span className="text-sm font-medium">{notification}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('tickets')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
            activeTab === 'tickets'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Wrench className="w-4 h-4" /> Room Repair & OOO Tickets {countSuffix(tickets.length)}
        </button>
        <button
          onClick={() => setActiveTab('lost_found')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
            activeTab === 'lost_found'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Package className="w-4 h-4" /> Lost & Found Register {countSuffix(lostFoundItems.length)}
        </button>
      </div>

      {activeTab === 'tickets' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 hover:border-slate-300 transition"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                      Room Repair
                    </span>
                    <h3 className="text-xl font-bold text-slate-900">Room {t.roomNumber}</h3>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full border ${
                        SEVERITY_COLORS[t.severity] || SEVERITY_COLORS.MEDIUM
                      }`}
                    >
                      {t.severity}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        STATUS_COLORS[t.status] || STATUS_COLORS.OPEN
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {t.issueDescription}
                </p>

                {t.isOutOfOrder && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-800 text-xs">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                    <div>
                      <span className="font-bold">Inventory Blocked (OOO)</span>
                      <div className="text-rose-600 font-mono">
                        {t.oooStartDate || 'Immediate'} → {t.oooEndDate || 'Until fixed'}
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t flex justify-between items-center text-xs text-slate-400">
                  <span>Reported by {t.reportedBy}</span>
                  {t.status !== 'RESOLVED' && (
                    <button
                      onClick={() => handleResolveTicket(t.id, t.roomNumber)}
                      className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-semibold hover:bg-emerald-100 transition"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* LOST & FOUND REGISTER */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500 font-semibold">
                <tr>
                  <th className="p-3.5">Room</th>
                  <th className="p-3.5">Item Description</th>
                  <th className="p-3.5">Location Found</th>
                  <th className="p-3.5">Found By Staff</th>
                  <th className="p-3.5">Claim Status</th>
                  <th className="p-3.5">Guest Handover</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lostFoundItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="p-3.5 font-bold text-teal-800">Room {item.roomNumber}</td>
                    <td className="p-3.5 font-semibold text-slate-900">{item.itemName}</td>
                    <td className="p-3.5 text-xs text-slate-600">{item.locationFound}</td>
                    <td className="p-3.5 text-xs text-slate-600">{item.foundBy}</td>
                    <td className="p-3.5">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                          item.status === 'CLAIMED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs">
                      {item.guestName ? (
                        <div>
                          <span className="font-semibold text-slate-800">{item.guestName}</span>
                          <span className="block text-slate-400 font-mono">{item.claimedAt}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unclaimed</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      {item.status !== 'CLAIMED' && (
                        <button
                          onClick={() => handleClaimLostFound(item.id, item.itemName)}
                          className="px-3 py-1 bg-teal-50 border border-teal-200 text-teal-700 rounded-lg text-xs font-semibold hover:bg-teal-100 flex items-center gap-1 ml-auto"
                        >
                          <UserCheck className="w-3.5 h-3.5" /> Handover to Guest
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Raise Repair Ticket */}
      {showTicketModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900">Raise Room Repair / OOO Ticket</h3>
              <button onClick={() => setShowTicketModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Room Number *</label>
                  <input
                    type="text"
                    value={ticketForm.roomNumber}
                    onChange={(e) => setTicketForm({ ...ticketForm, roomNumber: e.target.value })}
                    className="w-full mt-1 px-3.5 py-2 border border-slate-200 rounded-xl font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Severity *</label>
                  <select
                    value={ticketForm.severity}
                    onChange={(e) => setTicketForm({ ...ticketForm, severity: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="LOW">Low (Minor cosmetic)</option>
                    <option value="MEDIUM">Medium (Routine fix)</option>
                    <option value="HIGH">High (AC / Geyser breakdown)</option>
                    <option value="EMERGENCY">Emergency (Pipe burst / Electrical danger)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Issue Description *</label>
                <textarea
                  value={ticketForm.issueDescription}
                  onChange={(e) => setTicketForm({ ...ticketForm, issueDescription: e.target.value })}
                  placeholder="Detail the issue (e.g., Geyser not heating, washroom faucet dripping)..."
                  className="w-full mt-1 p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500"
                  rows={3}
                  required
                />
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ticketForm.isOutOfOrder}
                    onChange={(e) => setTicketForm({ ...ticketForm, isOutOfOrder: e.target.checked })}
                    className="w-4 h-4 text-teal-600 rounded"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Mark Room Out-of-Order (Block Online & PMS Sales)
                  </span>
                </label>

                {ticketForm.isOutOfOrder && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="text-xs text-slate-500">Block Start Date</label>
                      <input
                        type="date"
                        value={ticketForm.oooStartDate}
                        onChange={(e) => setTicketForm({ ...ticketForm, oooStartDate: e.target.value })}
                        className="w-full mt-1 px-3 py-1.5 border rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500">Block End Date</label>
                      <input
                        type="date"
                        value={ticketForm.oooEndDate}
                        onChange={(e) => setTicketForm({ ...ticketForm, oooEndDate: e.target.value })}
                        className="w-full mt-1 px-3 py-1.5 border rounded-lg text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowTicketModal(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 text-white rounded-xl font-semibold hover:bg-teal-700"
                >
                  Create Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Log Found Item */}
      {showLfModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900">Log Found Item in Guest Room</h3>
              <button onClick={() => setShowLfModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateLostFound} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Room Number *</label>
                  <input
                    type="text"
                    value={lfForm.roomNumber}
                    onChange={(e) => setLfForm({ ...lfForm, roomNumber: e.target.value })}
                    className="w-full mt-1 px-3.5 py-2 border border-slate-200 rounded-xl font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Found By Staff *</label>
                  <input
                    type="text"
                    value={lfForm.foundBy}
                    onChange={(e) => setLfForm({ ...lfForm, foundBy: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Item Description *</label>
                <input
                  type="text"
                  value={lfForm.itemName}
                  onChange={(e) => setLfForm({ ...lfForm, itemName: e.target.value })}
                  placeholder="e.g., Apple iPhone Charger, Prescription Eyeglasses"
                  className="w-full mt-1 px-3.5 py-2 border border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Location Found in Room</label>
                <input
                  type="text"
                  value={lfForm.locationFound}
                  onChange={(e) => setLfForm({ ...lfForm, locationFound: e.target.value })}
                  placeholder="e.g., Bedside Drawer, Wardrobe top shelf"
                  className="w-full mt-1 px-3.5 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowLfModal(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 text-white rounded-xl font-semibold hover:bg-teal-700"
                >
                  Register Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

