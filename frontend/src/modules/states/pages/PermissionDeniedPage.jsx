import React from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, SlidersHorizontal, Lock, CheckCircle2 } from 'lucide-react';
import { useMockSessionStore, ROLES } from '@/shared/store/mockSessionStore';

export default function PermissionDeniedPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { role, setRole, checkAccess, setDevBarOpen } = useMockSessionStore();

  const restrictedPath = searchParams.get('restrictedPath') || '/reports';
  const accessCheck = checkAccess(restrictedPath);
  const currentRole = ROLES[role] || ROLES.OWNER;

  return (
    <div className="max-w-xl mx-auto py-12 px-4 font-sans animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-xl text-center space-y-6">
        {/* Icon */}
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center shadow-inner">
          <ShieldAlert className="w-8 h-8" />
        </div>

        {/* Header */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-amber-700 uppercase tracking-widest bg-amber-100/70 px-3 py-1 rounded-full">
            HTTP 403 Forbidden
          </span>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Access Restricted
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {accessCheck.reason || (
              <>
                You do not have the necessary permissions assigned to your role ({currentRole.label}) to access{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-xs text-slate-800">
                  {restrictedPath}
                </code>.
              </>
            )}
          </p>
        </div>

        {/* Active Role Card */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Active Session Role:</span>
            <span className="font-bold text-slate-800 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
              {currentRole.label} ({role})
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            For operational security, critical financial ledger reports, pricing matrix updates, and system configuration are restricted to Business Owners and Branch Managers.
          </div>
        </div>

        {/* Quick Dev Switcher for testing */}
        <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 text-left space-y-3">
          <div className="flex items-center gap-2 text-teal-900 font-bold text-xs">
            <SlidersHorizontal className="w-4 h-4 text-teal-700" />
            <span>Developer Quick Bypass</span>
          </div>
          <p className="text-[11px] text-teal-800 leading-relaxed">
            Switch your simulated role to <strong>Owner</strong> to view this screen immediately during review:
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setRole('OWNER');
                navigate(restrictedPath, { replace: true });
              }}
              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors shadow-xs"
            >
              Elevate to Owner Role
            </button>
            <button
              onClick={() => {
                setRole('MANAGER');
                navigate(restrictedPath, { replace: true });
              }}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-teal-100 border border-teal-300 text-teal-800 text-xs font-semibold transition-colors"
            >
              Elevate to Manager
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex items-center justify-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Dashboard
          </button>
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
