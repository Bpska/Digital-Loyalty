import React from 'react';
import { PanelTop, PanelLeft, CheckCircle2 } from 'lucide-react';
import { useNavbarPosition } from '@/shared/hooks/useNavbarPosition';

export default function NavbarPositionCard() {
  const [navbarPosition, setNavbarPosition] = useNavbarPosition();

  const options = [
    {
      id: 'top',
      title: 'Top Navbar',
      badge: 'Default',
      description: 'Horizontal navigation bar across the top with full-width workspace.',
      Icon: PanelTop,
    },
    {
      id: 'side',
      title: 'Side Navbar',
      badge: 'Collapsible',
      description: 'Vertical navigation sidebar on the left with pin and hover expand.',
      Icon: PanelLeft,
    },
  ];

  return (
    <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-black text-slate-900">Navigation Bar Position</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Customize where the main navigation bar appears across your workspace. Top Navbar is enabled by default.
          </p>
        </div>
        <span className="self-start sm:self-center text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          Active: {navbarPosition === 'top' ? 'Top Navbar' : 'Side Navbar'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {options.map(({ id, title, badge, description, Icon }) => {
          const active = navbarPosition === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setNavbarPosition(id)}
              className={`text-left p-4 rounded-xl border-2 transition-all flex items-start gap-3.5 ${
                active
                  ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-500/20'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600">
                      {badge}
                    </span>
                  </div>
                  {active && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{description}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
