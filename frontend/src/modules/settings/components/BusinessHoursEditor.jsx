import React, { useState } from 'react';
import { Clock, Copy } from 'lucide-react';
import { to12HourParts, from12HourParts } from '../utils/businessHoursTime';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const HOURS_12 = ['12', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11'];
const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

export { to12HourParts, from12HourParts };

function TimeSelector({ label, value, mode, onChange }) {
  const [rawH, rawM] = String(value || '09:00').split(':');
  const h24 = String(Math.max(0, Math.min(23, Number.parseInt(rawH, 10) || 0))).padStart(2, '0');
  const mStr = String(Math.max(0, Math.min(59, Number.parseInt(rawM, 10) || 0))).padStart(2, '0');
  const parts12 = to12HourParts(`${h24}:${mStr}`);

  if (mode === '24h') {
    return (
      <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1">
        <select
          aria-label={`${label} hour (24h)`}
          value={h24}
          onChange={(e) => onChange(`${e.target.value}:${mStr}`)}
          className="h-8 rounded-md bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
        >
          {HOURS_24.map((h) => (
            <option key={h} value={h}>{h}</option>
          ))}
        </select>
        <span className="text-xs font-bold text-slate-400">:</span>
        <select
          aria-label={`${label} minute`}
          value={mStr}
          onChange={(e) => onChange(`${h24}:${e.target.value}`)}
          className="h-8 rounded-md bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
        >
          {MINUTES_60.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1">
      <select
        aria-label={`${label} hour (12h)`}
        value={parts12.hour12}
        onChange={(e) => onChange(from12HourParts({ ...parts12, hour12: e.target.value }))}
        className="h-8 rounded-md bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
      >
        {HOURS_12.map((h) => (
          <option key={h} value={h}>{h}</option>
        ))}
      </select>
      <span className="text-xs font-bold text-slate-400">:</span>
      <select
        aria-label={`${label} minute`}
        value={parts12.minute}
        onChange={(e) => onChange(from12HourParts({ ...parts12, minute: e.target.value }))}
        className="h-8 rounded-md bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
      >
        {MINUTES_60.map((m) => (
          <option key={m} value={m}>{m}</option>
        ))}
      </select>
      <div className="ml-1 inline-flex rounded-lg bg-white border border-slate-200 p-0.5">
        {['AM', 'PM'].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(from12HourParts({ ...parts12, period: p }))}
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold transition-colors ${
              parts12.period === p
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function BusinessHoursEditor({
  hours,
  timeFormat: controlledTimeFormat,
  onChange,
  onTimeFormatChange,
}) {
  const [internalTimeFormat, setInternalTimeFormat] = useState('12h'); // '12h' | '24h'
  const timeFormat = controlledTimeFormat === '24h' || controlledTimeFormat === '12h'
    ? controlledTimeFormat
    : internalTimeFormat;

  const setTimeFormat = (next) => {
    const normalized = next === '24h' ? '24h' : '12h';
    if (onTimeFormatChange) {
      onTimeFormatChange(normalized);
    } else {
      setInternalTimeFormat(normalized);
    }
  };

  const setDay = (day, field, value) =>
    onChange({ ...hours, [day]: { open: '09:00', close: '21:00', ...hours[day], [field]: value } });

  const copyMonday = () =>
    onChange(Object.fromEntries(DAYS.map((day) => [day, { open: '09:00', close: '21:00', ...hours.Monday }])));

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
            <Clock className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Opening Hours</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Switch between 12-hour (AM/PM) or 24-hour clock format to set your daily schedule.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setTimeFormat('12h')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                timeFormat === '12h'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              12 Hour (AM/PM)
            </button>
            <button
              type="button"
              onClick={() => setTimeFormat('24h')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                timeFormat === '24h'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              24 Hour
            </button>
          </div>

          <button
            type="button"
            onClick={copyMonday}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Monday to all
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-100 px-4 sm:px-5">
        {DAYS.map((day) => {
          const value = { open: '09:00', close: '21:00', closed: false, ...hours[day] };
          const overnight = !value.closed && value.close < value.open;
          return (
            <div key={day} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-3 py-3.5 sm:grid-cols-[6.5rem_5.5rem_1fr]">
              <span className="text-sm font-semibold text-slate-700">{day}</span>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  aria-label={`${day} open`}
                  checked={!value.closed}
                  onChange={(event) => setDay(day, 'closed', !event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                />
                {value.closed ? 'Closed' : 'Open'}
              </label>

              <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1">
                {value.closed ? (
                  <div className="flex h-10 items-center text-sm text-slate-400">Closed all day</div>
                ) : (
                  <>
                    <TimeSelector
                      label={`${day} opening`}
                      value={value.open}
                      mode={timeFormat}
                      onChange={(nextVal) => setDay(day, 'open', nextVal)}
                    />
                    <span className="text-xs font-semibold text-slate-400">to</span>
                    <TimeSelector
                      label={`${day} closing`}
                      value={value.close}
                      mode={timeFormat}
                      onChange={(nextVal) => setDay(day, 'close', nextVal)}
                    />
                    {overnight && <span className="text-[11px] font-semibold text-amber-700">Closes next day</span>}
                    {value.open === value.close && (
                      <span role="alert" className="text-xs font-medium text-rose-700">
                        Choose different opening and closing times.
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50 p-4 sm:px-5">
        <span className="mr-1 text-xs font-semibold text-slate-500">Quick fill</span>
        {[
          { label: 'Every day · 9 AM–9 PM', open: '09:00', close: '21:00' },
          { label: 'Mon–Sat · 9 AM–9 PM', open: '09:00', close: '21:00', sundayClosed: true },
          { label: '24 Hours (Open 12 AM–11:59 PM)', open: '00:00', close: '23:59' },
        ].map((preset) => (
          <button
            type="button"
            key={preset.label}
            onClick={() =>
              onChange(
                Object.fromEntries(
                  DAYS.map((day) => [
                    day,
                    { open: preset.open, close: preset.close, closed: !!preset.sundayClosed && day === 'Sunday' },
                  ]),
                ),
              )
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </section>
  );
}
