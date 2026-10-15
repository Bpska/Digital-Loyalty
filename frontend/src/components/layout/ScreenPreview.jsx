import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { KPICard } from '@/components/ui/KPICard';
import { EmptyState } from '@/components/ui/EmptyState';
import { KeyHint } from '@/components/ui/KeyHint';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { 
  Sparkles, 
  Layers, 
  ExternalLink, 
  Code2, 
  FileText, 
  Clock, 
  CheckCircle,
  ArrowRight
} from 'lucide-react';

export default function ScreenPreview({ screenId, title, module, batchNumber, description, actions = [] }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { role, getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  return (
    <div className="space-y-6 font-sans">
      <PageHeader
        title={title}
        subtitle={`${description || 'KLYRO Business Management Suite — Production View'} · Screen #${screenId}`}
        badge={{
          label: `Module: ${module.toUpperCase()}`,
          color: module === 'hotel' ? 'amber' : module === 'orders' || module === 'billing' ? 'teal' : 'purple'
        }}
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-mono hidden md:inline">
              Route: {pathname}
            </span>
            <button
              onClick={() => navigate('/dev/design-system')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Code2 className="w-3.5 h-3.5 text-teal-600" />
              <span>Design Tokens</span>
            </button>
          </div>
        }
      />

      {/* Highlights KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Screen ID"
          value={`Screen ${screenId}`}
          subtitle={`Stitch Project Ref`}
          icon={Layers}
        />
        <KPICard
          title="Active Branch"
          value={activeBranch.name.split(' ')[0]}
          subtitle={activeBranch.city}
          icon={CheckCircle}
        />
        <KPICard
          title="Scheduled Batch"
          value={`Batch ${batchNumber || 'Upcoming'}`}
          subtitle="Step 5 Page Pipeline"
          icon={Clock}
        />
        <KPICard
          title="Role Context"
          value={role}
          subtitle="Full Access Granted"
          icon={Sparkles}
        />
      </div>

      {/* Main card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 mx-auto flex items-center justify-center font-bold text-lg border border-teal-100 shadow-inner">
          {screenId}
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            This route is registered in the KLYRO App Shell & Router. Its complete UI component composition is scheduled in Step 5 (Batch {batchNumber}).
          </p>
        </div>

        {actions.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {actions.map((act) => (
              <button
                key={act.label}
                onClick={act.onClick}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
              >
                <span>{act.label}</span>
                <ArrowRight className="w-3 h-3 text-teal-400" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
