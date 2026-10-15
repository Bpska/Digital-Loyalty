import React, { useState } from 'react';
import { Store, Coffee, Pill, Stethoscope, Building2 } from 'lucide-react';
import CounterBilling from './components/CounterBilling';

export default function BillingModeSwitcher() {
  const [activeMode, setActiveMode] = useState('RETAIL');

  const modes = [
    { id: 'RETAIL', name: 'Counter', icon: Store, component: CounterBilling },
    { id: 'CAFE', name: 'Cafe / Restaurant', icon: Coffee, component: () => <div className="p-8 text-center text-slate-500">Cafe mode under construction</div> },
    { id: 'PHARMACY', name: 'Pharmacy', icon: Pill, component: () => <div className="p-8 text-center text-slate-500">Pharmacy mode under construction</div> },
    { id: 'CLINIC', name: 'Clinic', icon: Stethoscope, component: () => <div className="p-8 text-center text-slate-500">Clinic mode under construction</div> },
    { id: 'HOTEL', name: 'Hotel', icon: Building2, component: () => <div className="p-8 text-center text-slate-500">Hotel mode under construction</div> },
  ];

  const ActiveComponent = modes.find((m) => m.id === activeMode)?.component || CounterBilling;

  return (
    <div className="flex min-h-[calc(100vh-80px)] flex-col bg-slate-50">
      {/* Mode Switcher Bar */}
      <div className="border-b bg-white px-4 py-2 shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto pb-1">
          {modes.map((mode) => (
            <button
              key={mode.id}
              onClick={() => setActiveMode(mode.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeMode === mode.id
                  ? 'bg-orange-100 text-orange-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <mode.icon className="h-4 w-4" />
              {mode.name}
            </button>
          ))}
        </div>
      </div>

      {/* Active POS Workspace */}
      <div className="flex-1">
        <ActiveComponent />
      </div>
    </div>
  );
}
