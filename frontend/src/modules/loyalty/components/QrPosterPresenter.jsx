import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  QrCode,
  Sparkles,
  Award,
  ShieldCheck,
  Maximize2,
  Minimize2,
  ArrowLeft,
  Store,
  CheckCircle2,
  Users
} from 'lucide-react';

export default function QrPosterPresenter() {
  const navigate = useNavigate();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [checkinsToday, setCheckinsToday] = useState(48);
  const [activeSlide, setActiveSlide] = useState(0);

  const SLIDES = [
    {
      title: 'Scan & Earn 10 Pts per ₹100',
      subtitle: 'Redeemable across Hotel Stays, Rooftop Dining, and MedStore',
      badge: '10% REWARD VALUE'
    },
    {
      title: 'Instant ₹200 Welcome Voucher',
      subtitle: 'Unlocked automatically upon your very first digital check-in',
      badge: 'NEW MEMBER PERK'
    },
    {
      title: 'Digital Stamp Card • 6 Visits = Free Gift',
      subtitle: 'Collect stamps on bills above ₹500 for complimentary Chef specials',
      badge: 'STAMP LOYALTY'
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [SLIDES.length]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-white flex flex-col justify-between p-6 sm:p-10 select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/loyalty/posters')}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800/80 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Exit Presenter</span>
          </button>
          <div className="h-4 w-px bg-slate-700"></div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Store className="h-4 w-4 text-teal-400" />
            <span>Kalinga Residency Puri • Marine Drive</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Geofence Active (150m)
          </span>
          <button
            onClick={toggleFullscreen}
            className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Center Stage */}
      <div className="my-auto flex flex-col items-center text-center space-y-6 max-w-xl mx-auto">
        <div className="space-y-2">
          <CountBadge count={SLIDES[activeSlide].badge} className="rounded-full bg-teal-500/20 border border-teal-500/30 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-teal-300 inline-block" />
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white transition-all">
            {SLIDES[activeSlide].title}
          </h1>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            {SLIDES[activeSlide].subtitle}
          </p>
        </div>

        {/* Dynamic Glowing QR Code Card */}
        <div className="relative p-2 rounded-3xl bg-gradient-to-tr from-teal-500 via-amber-400 to-emerald-400 shadow-2xl shadow-teal-500/20 animate-pulse">
          <div className="rounded-[22px] bg-white p-6 shadow-inner flex flex-col items-center">
            {/* Real SVG QR pattern illustration */}
            <div className="w-56 h-56 rounded-2xl bg-slate-900 p-4 flex flex-col items-center justify-center relative overflow-hidden">
              <QrCode className="w-48 h-48 text-white" />
              <div className="absolute inset-0 bg-gradient-to-t from-teal-500/20 to-transparent pointer-events-none"></div>
            </div>
            <div className="mt-4 text-center">
              <span className="text-xs font-black text-slate-900 tracking-wider uppercase block">
                Open Camera to Scan & Earn
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                No app installation required • Instant Web PWA
              </span>
            </div>
          </div>
        </div>

        {/* Dots Indicator */}
        <div className="flex items-center gap-2">
          {SLIDES.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${
                activeSlide === i ? 'w-6 bg-teal-400' : 'w-2 bg-slate-700'
              }`}
            ></span>
          ))}
        </div>
      </div>

      {/* Bottom Counter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-teal-400" />
          <span>Today's Happy Check-ins: <strong className="text-white font-black">{checkinsToday} guests</strong></span>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-teal-400" />
            <span>Anti-Fraud GPS Validation</span>
          </span>
          <span>Powered by <strong>HeyLane</strong></span>
        </div>
      </div>
    </div>
  );
}
