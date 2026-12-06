const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clocks = new Map<string, Intl.DateTimeFormat>();
const defaultZone = 'Asia/Kolkata';

type Hours = { label: string | null; isOpen: boolean | null };
type Window = { start: number; end: number };

function localTime(now: Date, timeZone: string) {
  let clock = clocks.get(timeZone);
  if (!clock) {
    try {
      clock = new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    } catch (error) {
      if (error instanceof RangeError && timeZone !== defaultZone) return localTime(now, defaultZone);
      throw error;
    }
    clocks.set(timeZone, clock);
  }
  const parts = clock.formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((value) => value.type === type)?.value;
  return { day: weekdays.indexOf(part('weekday') ?? ''), minute: Number(part('hour')) * 60 + Number(part('minute')) };
}

function minutes(value: string): number | null {
  const match = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const period = match[3]?.toLowerCase();
  if (minute >= 60 || (period ? hour < 1 || hour > 12 : hour > 24 || (hour === 24 && minute !== 0))) return null;
  return (period ? (hour % 12) + (period === 'pm' ? 12 : 0) : hour) * 60 + minute;
}

function windowFor(start: string, end: string): Window | null {
  const open = minutes(start);
  const close = minutes(end);
  return open === null || open === 1440 || close === null ? null : { start: open, end: close };
}

export function nearbyOpeningHours(raw: unknown, timeZone: string, now: Date): Hours {
  const { day, minute } = localTime(now, timeZone);
  let label: string | null = null;
  let today: Window | null = null;
  let yesterday: Window | null = null;
  let yesterdayLabel: string | null = null;
  let closed = false;
  if (typeof raw === 'string') {
    label = raw.trim() || null;
    if (label && /^(?:open\s+)?(?:24\s*hours?|24\s*\/\s*7)$/i.test(label)) return { label, isOpen: true };
    closed = /^closed(?: today)?$/i.test(label ?? '');
    const parts = label?.split(/\s*(?:[-–—]|\bto\b)\s*/i);
    if (parts?.length === 2) {
      today = yesterday = windowFor(parts[0]!, parts[1]!);
      yesterdayLabel = label;
    }
  } else if (raw && typeof raw === 'object') {
    const schedule = raw as Record<string, { open?: string; close?: string; closed?: boolean } | undefined>;
    const entryFor = (index: number) => {
      const name = weekdays[index]!;
      return schedule[name] ?? schedule[name.toLowerCase()];
    };
    const entry = entryFor(day);
    const previous = entryFor((day + 6) % 7);
    closed = entry?.closed === true;
    if (!closed && typeof entry?.open === 'string' && typeof entry.close === 'string') {
      today = windowFor(entry.open, entry.close);
      if (today) label = `${entry.open} – ${entry.close}`;
    }
    if (closed) label = 'Closed today';
    if (!previous?.closed && typeof previous?.open === 'string' && typeof previous.close === 'string') {
      yesterday = windowFor(previous.open, previous.close);
      if (yesterday) yesterdayLabel = `${previous.open} – ${previous.close}`;
    }
  }
  if (yesterday && yesterday.end < yesterday.start && minute < yesterday.end) return { label: yesterdayLabel, isOpen: true };
  if (today) {
    return { label, isOpen: minute >= today.start && (today.end < today.start || minute < today.end) };
  }
  return { label, isOpen: closed ? false : null };
}
