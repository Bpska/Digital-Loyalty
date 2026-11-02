import React from 'react';

export default function TaxInvoicesMasterPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-2xl font-bold text-slate-900">Tax and invoice settings</h1>
      <p className="mt-4 rounded border border-amber-200 bg-amber-50 p-4 text-amber-900">Invoice numbering, tax rates, and electronic invoicing settings are unavailable until they are loaded from the business API.</p>
    </main>
  );
}
