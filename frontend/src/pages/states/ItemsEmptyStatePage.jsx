import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function ItemsEmptyStatePage() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col w-full min-h-screen bg-background font-body-md text-on-surface antialiased">
      {/* Control Header & Filters (Dimmed/Empty context) */}
      <div className="p-6 lg:p-8 flex flex-col gap-4 max-w-[1600px] mx-auto w-full">
        {/* Breadcrumb & Status Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-on-surface-variant text-xs font-semibold">
            <span className="hover:text-on-surface transition-colors cursor-pointer" onClick={() => navigate('/dashboard/business')}>Operations</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="hover:text-on-surface transition-colors cursor-pointer" onClick={() => navigate('/inventory/stock')}>Inventory</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-on-surface">Items Catalog</span>
          </div>
          <div className="flex items-center gap-2 bg-surface-container-high px-3.5 py-1 rounded-full shadow-xs">
            <span className="w-2 h-2 rounded-full bg-secondary-container animate-pulse"></span>
            <span className="text-xs text-on-surface font-semibold">Catalog Sync: Ready (0 SKUs)</span>
          </div>
        </div>

        {/* Title and Filter Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-outline-variant/20">
          <div>
            <h1 className="font-headline-lg text-2xl lg:text-3xl font-bold text-on-surface tracking-tight">
              Items &amp; Catalog
            </h1>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Unified master directory across retail, F&amp;B menu, rooms, and pharmaceutical dispensaries.
            </p>
          </div>

          {/* Dimmed Filter Strip */}
          <div className="flex items-center gap-2 opacity-50 pointer-events-none select-none">
            <div className="relative flex items-center w-56">
              <span className="material-symbols-outlined absolute left-2.5 text-[18px] text-outline">search</span>
              <input
                disabled
                type="text"
                placeholder="Search catalog items..."
                className="w-full h-9 pl-8 pr-2 bg-surface-container text-on-surface rounded-xl text-xs placeholder:text-outline cursor-not-allowed"
              />
            </div>
            <div className="flex items-center bg-surface-container rounded-xl p-0.5 shadow-xs text-xs">
              <button disabled className="px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface shadow-xs font-medium">All</button>
              <button disabled className="px-3 py-1.5 rounded-lg text-on-surface-variant">Food &amp; Beverage</button>
              <button disabled className="px-3 py-1.5 rounded-lg text-on-surface-variant">Pharma</button>
              <button disabled className="px-3 py-1.5 rounded-lg text-on-surface-variant">Rooms</button>
            </div>
          </div>
        </div>

        {/* Main Canvas Section */}
        <div className="pb-12 flex flex-col items-center">
          {/* Centered Empty State Container */}
          <div className="w-full max-w-3xl my-4 bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/20 p-8 sm:p-12 flex flex-col items-center text-center relative overflow-hidden">
            {/* Ambient Glow Behind Vector */}
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-80 h-80 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>

            {/* Custom High-Fidelity Modern Vector Illustration */}
            <div className="relative w-64 h-56 mb-4 flex items-center justify-center">
              <svg className="w-full h-full drop-shadow-sm" fill="none" viewBox="0 0 280 240" xmlns="http://www.w3.org/2000/svg">
                <ellipse className="text-surface-container-high opacity-70" cx="140" cy="205" fill="currentColor" rx="100" ry="20"></ellipse>
                <ellipse className="text-surface-container-highest" cx="140" cy="202" fill="currentColor" rx="72" ry="12"></ellipse>

                {/* Back Flaps of Inventory Box */}
                <path d="M72 108 L140 76 L140 102 L72 134 Z" fill="#00504a" opacity="0.3"></path>
                <path d="M208 108 L140 76 L140 102 L208 134 Z" fill="#00504a" opacity="0.45"></path>

                {/* Floating Product Tag */}
                <g className="animate-bounce" style={{ animationDuration: '3.2s' }}>
                  <rect className="filter drop-shadow-md" fill="#ffffff" height="58" rx="6" width="46" x="52" y="56"></rect>
                  <rect fill="#9cf2e8" height="20" opacity="0.6" rx="3" width="38" x="56" y="60"></rect>
                  <circle cx="75" cy="70" fill="#005c55" r="4"></circle>
                  <line stroke="#141b2b" strokeLinecap="round" strokeWidth="2" x1="60" x2="60" y1="90" y2="102"></line>
                  <line stroke="#141b2b" strokeLinecap="round" strokeWidth="1.5" x1="65" x2="65" y1="90" y2="102"></line>
                  <line stroke="#141b2b" strokeLinecap="round" strokeWidth="3" x1="70" x2="70" y1="90" y2="102"></line>
                  <line stroke="#141b2b" strokeLinecap="round" strokeWidth="1" x1="77" x2="77" y1="90" y2="102"></line>
                  <line stroke="#141b2b" strokeLinecap="round" strokeWidth="2.5" x1="82" x2="82" y1="90" y2="102"></line>
                  <line stroke="#141b2b" strokeLinecap="round" strokeWidth="1.5" x1="88" x2="88" y1="90" y2="102"></line>
                </g>

                {/* Floating F&B QR / Kitchen Token */}
                <g className="animate-bounce" style={{ animationDuration: '2.8s', animationDelay: '0.4s' }}>
                  <rect className="filter drop-shadow-md" fill="#fea619" height="50" opacity="0.95" rx="6" width="48" x="180" y="44"></rect>
                  <circle cx="204" cy="62" fill="#ffffff" r="10"></circle>
                  <path d="M201 59 L207 65 M207 59 L201 65" stroke="#855300" strokeLinecap="round" strokeWidth="2"></path>
                  <rect fill="#ffffff" height="4" opacity="0.8" rx="2" width="28" x="190" y="79"></rect>
                </g>

                {/* Core Box Body */}
                <path d="M72 134 L140 168 L140 216 L72 182 Z" fill="#0f766e"></path>
                <path d="M208 134 L140 168 L140 216 L208 182 Z" fill="#005c55"></path>
                <path d="M72 134 L140 168 L208 134 L140 102 Z" fill="#80d5cb" opacity="0.4"></path>
                <path d="M72 134 L40 114 L58 96 L90 125 Z" fill="#0f766e" opacity="0.85"></path>
                <path d="M208 134 L240 114 L222 96 L190 125 Z" fill="#005c55" opacity="0.85"></path>

                {/* Scanner Beam */}
                <polygon fill="url(#laserGrad)" opacity="0.65" points="140,88 100,166 180,166"></polygon>
                <line stroke="#fea619" strokeDasharray="4 3" strokeWidth="2" x1="96" x2="184" y1="166" y2="166"></line>

                {/* Laser Gun */}
                <g transform="translate(136, 68) rotate(-15)">
                  <rect fill="#141b2b" height="16" rx="4" width="28" x="-14" y="-8"></rect>
                  <rect fill="#80d5cb" height="4" rx="1.5" width="20" x="-10" y="-5"></rect>
                  <path d="M-8 8 L-4 22 L6 22 L4 8 Z" fill="#293040"></path>
                  <circle cx="-6" cy="12" fill="#fea619" r="2.5"></circle>
                </g>

                {/* Sparkles */}
                <path d="M232 40 Q232 48 240 48 Q232 48 232 56 Q232 48 224 48 Q232 48 232 40 Z" fill="#0f766e"></path>
                <path d="M42 146 Q42 151 47 151 Q42 151 42 156 Q42 151 37 151 Q42 151 42 146 Z" fill="#fea619"></path>

                <defs>
                  <linearGradient gradientUnits="userSpaceOnUse" id="laserGrad" x1="140" x2="140" y1="88" y2="166">
                    <stop offset="0%" stopColor="#fea619" stopOpacity="0.8"></stop>
                    <stop offset="100%" stopColor="#0f766e" stopOpacity="0"></stop>
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* Main Copy Block */}
            <h2 className="text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
              No items in your catalog yet
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant max-w-lg mt-1.5 leading-relaxed">
              Add your first item or import from Excel to start billing at counters, tracking kitchen KOTs, and managing live stock alerts.
            </p>

            {/* Primary Action CTAs */}
            <div className="flex flex-col sm:flex-row items-center gap-3 mt-6 w-full sm:w-auto">
              <button
                onClick={() => navigate('/inventory/items/add')}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-primary-container hover:bg-primary text-on-primary font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-sm hover:shadow transition-all group"
              >
                <span className="material-symbols-outlined text-[20px] transition-transform group-hover:scale-110">add_circle</span>
                <span>Add Your First Item</span>
                <span className="text-[10px] bg-white/20 text-on-primary px-1 rounded ml-1 font-mono">N</span>
              </button>

              <button
                onClick={() => alert('Launching CSV Bulk Import Wizard')}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-surface-container-lowest hover:bg-surface-container text-on-surface font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl border border-outline-variant/30 shadow-xs transition-all"
              >
                <span className="material-symbols-outlined text-[20px] text-primary">upload_file</span>
                <span>Import from Excel / CSV</span>
              </button>
            </div>

            {/* Onboarding Mini Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-8 pt-6 w-full text-left bg-surface-container-low p-4 rounded-xl border border-outline-variant/15">
              <div 
                onClick={() => alert('Downloading Sample F&B and Pharmacy CSV templates...')}
                className="flex flex-col justify-between p-3 rounded-lg bg-surface-container-lowest hover:bg-surface transition-all cursor-pointer border border-outline-variant/10 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-primary mb-1">
                    <span className="material-symbols-outlined text-[18px]">download_for_offline</span>
                    <span className="text-xs font-bold text-on-surface">Sample CSV Files</span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant leading-snug">Download ready-to-use menu &amp; pharma batch templates.</p>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-primary font-semibold mt-3">
                  <span>Get templates</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </div>
              </div>

              <div 
                onClick={() => alert('Migrate POS data from Marg, Petpooja, or Tally')}
                className="flex flex-col justify-between p-3 rounded-lg bg-surface-container-lowest hover:bg-surface transition-all cursor-pointer border border-outline-variant/10 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-secondary mb-1">
                    <span className="material-symbols-outlined text-[18px]">swap_horizontal_circle</span>
                    <span className="text-xs font-bold text-on-surface">Migrate POS Data</span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant leading-snug">Bulk migrate masters directly from Petpooja, Marg, or Tally ERP.</p>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-secondary font-semibold mt-3">
                  <span>Learn migration</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </div>
              </div>

              <div 
                onClick={() => alert('Opening live chat with KLYRO Operations Specialist')}
                className="flex flex-col justify-between p-3 rounded-lg bg-surface-container-lowest hover:bg-surface transition-all cursor-pointer border border-outline-variant/10 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-primary mb-1">
                    <span className="material-symbols-outlined text-[18px]">support_agent</span>
                    <span className="text-xs font-bold text-on-surface">1-on-1 Help</span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant leading-snug">Connect with a KLYRO operations specialist for custom mapping.</p>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-primary font-semibold mt-3">
                  <span>Schedule call</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </div>
              </div>
            </div>
          </div>

          {/* Active Outlets & Integration Pill Bar */}
          <div className="w-full max-w-3xl flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-2.5 bg-surface-container-high rounded-xl text-on-surface-variant text-[11px] shadow-xs border border-outline-variant/20">
            <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
              <span className="material-symbols-outlined text-[16px] text-primary">store</span>
              <span className="font-semibold text-on-surface">Active Outlets Linked:</span>
              <span className="bg-surface-container-lowest px-2 py-0.5 rounded text-on-surface font-medium">Spice Route Dining</span>
              <span className="bg-surface-container-lowest px-2 py-0.5 rounded text-on-surface font-medium">Kalinga Residency</span>
              <span className="bg-surface-container-lowest px-2 py-0.5 rounded text-on-surface font-medium">Sanjeevani Pharmacy</span>
            </div>
            <div className="flex items-center gap-1.5 text-on-surface-variant font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
              <span>Multi-tax GST Enabled</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
