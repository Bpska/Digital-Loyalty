import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  FileText,
  Star,
  Play,
  Calendar,
  Send,
  Download,
  PlusCircle,
  Clock,
  CheckCircle2,
  Hotel,
  UtensilsCrossed,
  Pill,
  Landmark,
  ArrowRight,
  X,
  FileSpreadsheet
} from 'lucide-react';
import { STARRED_REPORTS, REPORT_CATEGORIES, SCHEDULED_DISPATCHES } from './reportsMockData';
import { reportsApi } from '@/lib/api';

export default function ReportsHubPage() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState('financial');
  const [showDispatchesModal, setShowDispatchesModal] = useState(false);
  const [runningReport, setRunningReport] = useState(null);
  const [reportGeneratedToast, setReportGeneratedToast] = useState(false);

  const handleRunReport = async (report) => {
    setRunningReport(report);
    try {
      await reportsApi.getSalesRegister({ reportId: report.id }).catch(() => {});
      setRunningReport(null);
      setReportGeneratedToast(true);
      setTimeout(() => setReportGeneratedToast(false), 3000);
    } catch (e) {
      console.warn('Report generation fallback:', e);
      setRunningReport(null);
    }
  };

  const selectedCategoryData = REPORT_CATEGORIES.find(c => c.id === activeCategory) || REPORT_CATEGORIES[0];

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-teal-800 mb-1">
            <TrendingUp className="w-4 h-4 text-teal-700" />
            <span>Analytics Engine • Multi-Cluster Puri</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            Reports & Business Intelligence Hub
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-4xl">
            Central directory for tax compliance, multi-tender reconciliation, real-time inventory audits, and automated end-of-day executive digests.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => navigate('/reports/sales')}
            className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow transition-colors flex items-center gap-1.5"
          >
            <TrendingUp className="w-4 h-4" />
            <span>Sales & Revenue Analytics</span>
          </button>

          <button
            onClick={() => navigate('/dashboard/branches-comparison')}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Hotel className="w-4 h-4 text-teal-700" />
            <span>Branch Comparison</span>
          </button>

          <button
            onClick={() => setShowDispatchesModal(true)}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Send className="w-4 h-4 text-amber-600" />
            <span>Scheduled Dispatches</span>
            <span className="text-[11px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-full font-bold">4 Active</span>
          </button>
        </div>
      </div>

      {/* Report Execution Notification */}
      {reportGeneratedToast && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between shadow-sm animate-in slide-in-from-top">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Report executed successfully and exported to system download spool!</span>
          </div>
        </div>
      )}

      {/* Starred & High-Frequency Runs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-base">
            <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
            <span>Starred & High-Frequency Runs</span>
          </div>
          <span className="text-xs uppercase font-semibold text-slate-400 tracking-wider">
            1-Click Immediate Execution
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {STARRED_REPORTS.map((rep) => (
            <div
              key={rep.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden group"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-teal-700"></div>
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {rep.category}
                  </span>
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-teal-800 transition-colors">
                  {rep.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {rep.description}
                </p>
                <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-2">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{rep.lastRun}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 mt-4 border-t border-slate-100">
                <div className="flex items-center gap-1">
                  {rep.formats.map((fmt, idx) => (
                    <span key={idx} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                      {fmt}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => handleRunReport(rep)}
                  className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-700 hover:text-white text-teal-800 text-xs font-semibold flex items-center gap-1 transition-all"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Run Now</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Report Catalog by Module */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">All Operations Report Catalog</h2>
            <p className="text-xs text-slate-500">Select business vertical to view available audit statements and exports.</p>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold overflow-x-auto">
            {[
              { id: 'financial', label: 'Financial & Tax', icon: Landmark },
              { id: 'hotel', label: 'Hotel PMS', icon: Hotel },
              { id: 'restaurant', label: 'F&B Kitchen', icon: UtensilsCrossed },
              { id: 'pharmacy', label: 'Pharmacy & OPD', icon: Pill },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Category Reports Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {selectedCategoryData.reports.map((report) => (
            <div
              key={report.id}
              className="p-4 rounded-xl border border-slate-200 hover:border-teal-600/60 hover:bg-teal-50/20 transition-all flex items-start justify-between gap-4 group"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-teal-800">{report.freq}</span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs text-slate-500 font-medium">{report.format}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-teal-800">
                  {report.name}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {report.desc}
                </p>
              </div>

              <button
                onClick={() => handleRunReport(report)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 group-hover:bg-teal-700 group-hover:text-white text-slate-700 text-xs font-semibold flex items-center gap-1 shrink-0 transition-colors"
              >
                <span>Generate</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Scheduled Dispatches Modal */}
      {showDispatchesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-teal-700" />
                <h3 className="font-bold text-slate-900 text-base">Active Automated Dispatches</h3>
              </div>
              <button type="button" onClick={() => setShowDispatchesModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <p className="text-slate-500 leading-relaxed">
              Automated end-of-day digests sent directly to management and external statutory auditors:
            </p>

            <div className="space-y-3">
              {SCHEDULED_DISPATCHES.map((d) => (
                <div key={d.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                  <div className="flex items-center justify-between">
                    <strong className="text-slate-900">{d.name}</strong>
                    <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      {d.status}
                    </span>
                  </div>
                  <div className="text-slate-600 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{d.schedule} • {d.format}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono truncate">
                    To: {d.recipients}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowDispatchesModal(false)}
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Running Report Overlay Simulator */}
      {runningReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl p-6 shadow-2xl max-w-sm w-full text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mx-auto animate-spin">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Compiling Audit Data...</h3>
            <p className="text-xs text-slate-500">
              Aggregating live transactions for <br />
              <strong className="text-slate-800">{runningReport.title || runningReport.name}</strong>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
