import React from 'react';

export default function BusinessGstSummary({ settings }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-3 text-xs" data-business-gst>
    <span className="font-semibold text-slate-700">Business GST <span className="ml-1.5 rounded-md bg-slate-100 px-2 py-1 font-bold text-slate-900">{settings.loading ? 'Loading…' : `${settings.gstRate}%`}</span></span>
    {settings.error ? <span role="alert" className="text-red-700">Could not load business GST. <button type="button" className="font-semibold underline" onClick={() => settings.retry()}>Retry</button></span> : <span className="text-slate-500">From business profile{settings.priceIncludesTax && settings.gstRate > 0 ? ' · Included in prices' : ''}</span>}
  </div>;
}
