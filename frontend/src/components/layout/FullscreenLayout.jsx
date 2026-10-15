import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { ArrowLeft, Volume2, VolumeX, Maximize2, Minimize2, Clock } from 'lucide-react';
import DevToolbar from './DevToolbar';

export default function FullscreenLayout() {
  const navigate = useNavigate();
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none antialiased">
      {/* Discreet Header Toolbar */}
      <header className="h-10 px-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
            title="Exit Fullscreen Mode"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
          <span className="text-teal-400 font-semibold uppercase tracking-wider text-[11px]">
            Fullscreen Display Feed
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-400 font-mono text-xs">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>{currentTime}</span>
          </div>

          <button
            onClick={() => setMuted(!muted)}
            className="p-1 rounded text-slate-400 hover:text-white transition-colors"
            title={muted ? 'Unmute Audio Bell' : 'Mute Audio Bell'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-teal-400" />}
          </button>
        </div>
      </header>

      {/* Main Fullscreen Display Viewport */}
      <main className="flex-1 flex flex-col min-h-0 overflow-auto">
        <Outlet />
      </main>

      <DevToolbar />
    </div>
  );
}
