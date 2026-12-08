import { BadRequestException } from '@nestjs/common';

export const indiaDayKey = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
export function dashboardDateRange(input?: string) {
  const key = input || indiaDayKey(new Date());
  const calendar = new Date(`${key}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !Number.isFinite(calendar.getTime()) || calendar.toISOString().slice(0, 10) !== key) throw new BadRequestException('Choose a valid dashboard date.');
  const start = new Date(`${key}T00:00:00+05:30`);
  const end = new Date(start.getTime() + 86_400_000);
  const weekStart = new Date(start.getTime() - ((calendar.getUTCDay() + 6) % 7) * 86_400_000);
  const monthStart = new Date(`${key.slice(0, 8)}01T00:00:00+05:30`);
  return { key, start, end, weekStart, monthStart, yesterday: new Date(start.getTime() - 86_400_000), lastWeek: new Date(weekStart.getTime() - 7 * 86_400_000), thirtyDays: new Date(start.getTime() - 29 * 86_400_000) };
}
export const indiaHour = (date: Date) => new Date(date.getTime() + 330 * 60_000).getUTCHours();
