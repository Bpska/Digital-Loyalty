import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import DevToolbar from './DevToolbar';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between p-4 sm:p-6 font-sans relative overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-teal-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Brand Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between py-2 relative z-10">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-teal-600 text-white flex items-center justify-center font-black text-base shadow-lg shadow-teal-700/30">
            K
          </div>
          <div>
            <div className="font-bold text-white text-base tracking-tight leading-none">
              KLYRO <span className="text-teal-400 font-semibold text-xs">Business</span>
            </div>
            <div className="text-[10px] text-slate-400 tracking-wide mt-0.5">
              Unified Multi-Vertical Enterprise ERP
            </div>
          </div>
        </Link>

        <div className="text-xs text-slate-400 hidden sm:flex items-center gap-4">
          <Link to="/dev/design-system" className="hover:text-teal-300 transition-colors">
            Design Tokens
          </Link>
          <a href="tel:+918000123456" className="hover:text-teal-300 transition-colors">
            Support: 1800-KLYRO-99
          </a>
        </div>
      </header>

      {/* Centered Auth Viewport */}
      <main className="w-full max-w-lg mx-auto my-auto py-8 relative z-10">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="w-full max-w-5xl mx-auto py-3 text-center text-xs text-slate-500 relative z-10 border-t border-slate-800/60">
        <p>© 2026 KLYRO Business Technologies Pvt Ltd · Secured with ISO 27001 & GST Suvidha Provider API</p>
      </footer>

      <DevToolbar />
    </div>
  );
}
