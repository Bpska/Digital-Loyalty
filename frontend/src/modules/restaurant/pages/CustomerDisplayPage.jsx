import React from 'react';

export default function CustomerDisplayPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-8 text-center text-white">
      <div>
        <h1 className="text-3xl font-bold">Customer display</h1>
        <p className="mt-4 text-slate-300">No active bill is available. The display will show charges when a saved POS order is connected.</p>
      </div>
    </main>
  );
}
