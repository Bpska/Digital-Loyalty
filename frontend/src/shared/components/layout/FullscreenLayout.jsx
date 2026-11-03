import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import DevToolbar from './DevToolbar';

export default function FullscreenLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans select-none antialiased">
      <main className="flex-1 flex flex-col min-h-0 overflow-auto">
        <Outlet />
      </main>
      <DevToolbar />
    </div>
  );
}
