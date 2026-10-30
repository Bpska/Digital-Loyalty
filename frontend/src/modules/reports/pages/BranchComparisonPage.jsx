import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Hotel,
  TrendingUp,
  Store,
  Building2,
  Calendar,
  Download,
  PlusCircle,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Layers,
  Sparkles,
  Award,
  X
} from 'lucide-react';
import { reportsApi, branchesApi } from '@/modules/reports/api/reportsApi';

export default function BranchComparisonPage() {
  const navigate = useNavigate();
  const [timeHorizon, setTimeHorizon] = useState('7D');
  const [branches, setBranches] = useState([]);
  const [showAddBranchModal, setShowAddBranchModal] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchLoc, setNewBranchLoc] = useState('');
  const [newBranchCat, setNewBranchCat] = useState('Hospitality');
  const [saving, setSaving] = useState(false);

  const loadBranches = async () => {
    try {
      const res = await reportsApi.getBranches();
      const list = Array.isArray(res) ? res : (res?.data || []);
      const formatted = list.map((b, idx) => ({
        id: b.id,
        name: b.name,
        location: b.city || b.location || 'Central Corridor',
        category: b.category || 'Hospitality & Retail',
        color: idx % 2 === 0 ? 'teal' : 'amber',
        isPrimary: idx === 0,
        grossRevenue: Number(b.grossRevenue || 0),
        netRevenue: Number(b.netRevenue || 0),
        orderCount: Number(b.orderCount || 0),
        aov: Number(b.aov || 0),
        salesPerSqFt: 0,
        grossMarginPercent: 65.0,
        cogsPercent: 35.0,
        growthRate: 10.0,
        status: 'ACTIVE',
        channels: [{ name: 'Store Sales', revenue: Number(b.grossRevenue || 0) }]
      }));
      setBranches(formatted);
    } catch (err) {
      console.warn('Failed to load branches:', err);
    }
  };

  React.useEffect(() => {
    loadBranches();
  }, []);

  const totalGross = branches.reduce((sum, b) => sum + (b.grossRevenue || 0), 0);

  const handleAddBranch = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await reportsApi.createBranch({
        name: newBranchName || 'New Branch Outlet',
        code: `BR-${Date.now().toString().slice(-4)}`,
        city: newBranchLoc || 'Bhubaneswar Central'
      });
      await loadBranches();
      setShowAddBranchModal(false);
      setNewBranchName('');
      setNewBranchLoc('');
    } catch (err) {
      console.error('Error creating branch:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">
            <span>KLYRO Enterprise</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-teal-700">Multi-Unit Benchmarks</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Branch Performance & Comparison
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold">
              Multi-Unit Live
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Comparative performance, unit-level margins, sales per square foot, and cross-outlet velocity.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/reports/sales')}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-sm transition-colors"
          >
            Sales Report
          </button>
          <button
            onClick={() => setShowAddBranchModal(true)}
            className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow transition-colors flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Branch</span>
          </button>
        </div>
      </div>

      {/* 4 Bento Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Top Performing */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Top Performing Unit
              </span>
              <h3 className="font-bold text-slate-900 text-base mt-1">Kalinga Residency</h3>
              <p className="text-xs text-slate-500">Puri Beach Rd • Hospitality</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between">
            <div>
              <span className="text-[11px] text-slate-400">7-Day Gross Contribution</span>
              <div className="text-xl font-bold text-slate-900 font-mono">₹9,24,500.00</div>
            </div>
            <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-800 text-xs font-bold">
              50.2% Share
            </span>
          </div>
        </div>

        {/* Card 2: Highest Growth */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
                Highest Growth Velocity
              </span>
              <h3 className="font-bold text-slate-900 text-base mt-1">Masala Brew Café</h3>
              <p className="text-xs text-slate-500">Patia IT Corridor • F&B</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between">
            <div>
              <span className="text-[11px] text-slate-400">WoW Expansion</span>
              <div className="text-xl font-bold text-slate-900 font-mono">₹5,12,800.00</div>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs font-bold">
              +24.8% WoW
            </span>
          </div>
        </div>

        {/* Card 3: Best Retention */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">
                Patient & Client Retention
              </span>
              <h3 className="font-bold text-slate-900 text-base mt-1">Sanjeevani Clinic</h3>
              <p className="text-xs text-slate-500">Saheed Nagar • Healthcare</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between">
            <div>
              <span className="text-[11px] text-slate-400">Total Revenue</span>
              <div className="text-xl font-bold text-slate-900 font-mono">₹4,05,550.00</div>
            </div>
            <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-xs font-bold">
              88.4% Return
            </span>
          </div>
        </div>

        {/* Card 4: Total Multi-Unit Revenue */}
        <div className="bg-white rounded-xl border border-teal-200 shadow-sm p-5 flex flex-col justify-between bg-teal-50/20">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-teal-800 uppercase tracking-wider">
                Consolidated Group Sales
              </span>
              <h3 className="font-bold text-teal-900 text-base mt-1">Kalinga Group Holdings</h3>
              <p className="text-xs text-slate-500">{branches.length} Operating Branches</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-teal-100 flex items-end justify-between">
            <div>
              <span className="text-[11px] text-slate-500">Gross Aggregate</span>
              <div className="text-xl font-bold text-teal-900 font-mono">
                ₹{totalGross.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <span className="text-xs text-teal-700 font-bold">
              100% Synced
            </span>
          </div>
        </div>
      </div>

      {/* Revenue Share Comparative Visualizer */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-slate-900 text-base">Multi-Branch Revenue Contribution Ratio</h2>
            <p className="text-xs text-slate-500">Relative contribution across operating hospitality, café, and healthcare units.</p>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-600">Total: ₹{totalGross.toLocaleString('en-IN')}</span>
        </div>

        {/* Stacked Progress Bar */}
        <div className="w-full h-4 rounded-full overflow-hidden flex bg-slate-100">
          {branches.map((b, idx) => {
            const share = totalGross > 0 ? (b.grossRevenue / totalGross) * 100 : 0;
            const colors = ['bg-teal-700', 'bg-amber-500', 'bg-blue-600', 'bg-purple-600'];
            return (
              <div
                key={b.id}
                style={{ width: `${share}%` }}
                className={`${colors[idx % colors.length]} transition-all`}
                title={`${b.name}: ${share.toFixed(1)}%`}
              />
            );
          })}
        </div>

        {/* Legend Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {branches.map((b, idx) => {
            const share = totalGross > 0 ? (b.grossRevenue / totalGross) * 100 : 0;
            return (
              <div key={b.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1 text-xs">
                <div className="font-semibold text-slate-900 flex items-center justify-between">
                  <span>{b.name}</span>
                  <span className="font-mono font-bold text-teal-800">{share.toFixed(1)}%</span>
                </div>
                <div className="text-slate-500 font-mono">
                  ₹{b.grossRevenue.toLocaleString('en-IN')} Gross
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Benchmarking Comparison Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Unit-Level Key Operational Metrics</h3>
            <p className="text-xs text-slate-500">Sales velocity, customer ticket sizes, sales density, and gross margins.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <th className="px-4 py-3">Operating Unit</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Gross Sales (₹)</th>
                <th className="px-4 py-3 text-right">Invoices</th>
                <th className="px-4 py-3 text-right">AOV (₹)</th>
                <th className="px-4 py-3 text-right">Sales / Sq.Ft (₹)</th>
                <th className="px-4 py-3 text-right">Gross Margin %</th>
                <th className="px-4 py-3 text-right">Growth Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {branches.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5">
                    <div className="font-bold text-slate-900 text-sm">{b.name}</div>
                    <div className="text-[11px] text-slate-400">{b.location}</div>
                  </td>

                  <td className="px-4 py-3.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                      {b.category}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900">
                    ₹{b.grossRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono text-slate-600 font-medium">
                    {b.orderCount}
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono text-slate-800 font-semibold">
                    ₹{b.aov.toFixed(2)}
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono font-medium text-teal-800">
                    ₹{b.salesPerSqFt.toFixed(0)} / sq ft
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-700">
                    {b.grossMarginPercent}%
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono font-bold text-teal-800">
                    +{b.growthRate}% WoW
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Branch Modal */}
      {showAddBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <form onSubmit={handleAddBranch} className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Add New Branch Outlet</h3>
              <button type="button" onClick={() => setShowAddBranchModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Branch Name *</label>
                <input
                  type="text"
                  required
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="e.g. Kalinga Executive Suites — Bhubaneswar"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Physical Location</label>
                <input
                  type="text"
                  value={newBranchLoc}
                  onChange={(e) => setNewBranchLoc(e.target.value)}
                  placeholder="e.g. Janpath, Saheed Nagar"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Primary Category</label>
                <select
                  value={newBranchCat}
                  onChange={(e) => setNewBranchCat(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                >
                  <option>Hospitality & Hotel</option>
                  <option>Restaurant & Bar</option>
                  <option>Pharmacy & Clinic</option>
                  <option>Retail Counter</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddBranchModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold"
              >
                Create Branch
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
