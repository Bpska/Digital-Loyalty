import React from 'react';
import { Link } from 'react-router-dom';

export function CreatorPageHeader({ isRegister, onToggleAuth }) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-100 bg-white/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-2.5 shrink-0">
          <div className="w-9 h-9 bg-slate-950 border border-slate-700/80 rounded-lg p-1 flex items-center justify-center shrink-0">
            <img src="/brand/01-SVG/HeyLane-Symbol.svg" alt="HeyLane" className="w-full h-full object-contain" />
          </div>
          <img src="/brand/01-SVG/HeyLane-Master.svg" alt="HeyLane" className="h-6 w-auto object-contain hidden sm:block" />
        </Link>

        {/* Center Tag */}
        <div className="text-center select-none">
          <p className="text-xs font-bold text-[#64748B] uppercase tracking-widest leading-none">Creator Partner Program</p>
        </div>

        {/* Right: Toggle */}
        {onToggleAuth && (
          <button
            onClick={onToggleAuth}
            className="text-xs font-bold text-[#64748B] hover:text-[#0F172A] transition-colors shrink-0"
          >
            {isRegister ? 'Sign In' : 'Apply Now'}
          </button>
        )}
      </div>
    </header>
  );
}

export default CreatorPageHeader;
