import React from 'react';
import { Clock, Copy } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export default function BusinessHoursEditor({ hours, onChange }) {
  const setDay = (day, field, value) => onChange({ ...hours, [day]: { open: '09:00', close: '21:00', ...hours[day], [field]: value } });
  const copyMonday = () => onChange(Object.fromEntries(DAYS.map((day) => [day, { open: '09:00', close: '21:00', ...hours.Monday }])));
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
      <div className="flex items-center gap-3"><span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><Clock className="h-5 w-5" /></span><div><h2 className="text-base font-bold text-slate-900">Opening Hours</h2><p className="mt-1 text-sm text-slate-500">Let clients know when they can visit.</p></div></div>
      <button type="button" onClick={copyMonday} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"><Copy className="h-4 w-4" /> Copy Monday to all days</button>
    </div>
    <div className="divide-y divide-slate-100 px-4 sm:px-5">
      {DAYS.map((day) => {
        const value = { open: '09:00', close: '21:00', closed: false, ...hours[day] };
        const overnight = !value.closed && value.close < value.open;
        return <div key={day} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-3 py-4 sm:grid-cols-[7rem_6rem_1fr]">
          <span className="text-sm font-semibold text-slate-700">{day}</span>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600"><input type="checkbox" aria-label={`${day} open`} checked={!value.closed} onChange={(event) => setDay(day, 'closed', !event.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-emerald-700" />{value.closed ? 'Closed' : 'Open'}</label>
          <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1">
            {value.closed ? <div className="flex h-10 items-center text-sm text-slate-400">Closed all day</div> : <>
              <input type="time" aria-label={`${day} opening time`} value={value.open} onChange={(event) => setDay(day, 'open', event.target.value)} className="h-10 w-[8.25rem] min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm font-medium text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              <span className="text-sm text-slate-400">to</span>
              <input type="time" aria-label={`${day} closing time`} value={value.close} onChange={(event) => setDay(day, 'close', event.target.value)} className="h-10 w-[8.25rem] min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm font-medium text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              {overnight && <span className="text-xs text-amber-700">Closes next day</span>}
              {value.open === value.close && <span role="alert" className="text-xs text-rose-700">Choose different opening and closing times.</span>}
            </>}
          </div>
        </div>;
      })}
    </div>
    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50 p-4 sm:px-5"><span className="mr-1 text-sm text-slate-500">Quick fill</span>{[
      { label: 'Every day · 9 AM–9 PM', open: '09:00', close: '21:00' },
      { label: 'Mon–Sat · 9 AM–9 PM', open: '09:00', close: '21:00', sundayClosed: true },
    ].map((preset) => <button type="button" key={preset.label} onClick={() => onChange(Object.fromEntries(DAYS.map((day) => [day, { open: preset.open, close: preset.close, closed: !!preset.sundayClosed && day === 'Sunday' }])))} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:border-emerald-300 hover:text-emerald-700">{preset.label}</button>)}</div>
  </section>;
}
