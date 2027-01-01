import { BadRequestException } from '@nestjs/common';
import { dashboardDateRange, indiaDayKey, indiaHour } from './dashboard-date';

const DAY = 86_400_000;
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
export function financeRanges(start?: string, end?: string, compareStart?: string, compareEnd?: string) {
  const from = dashboardDateRange(start);
  const to = dashboardDateRange(end || from.key);
  const days = Math.round((to.end.getTime() - from.start.getTime()) / DAY);
  if (days < 1 || days > 3660) throw new BadRequestException('Choose a date range of up to ten years, with the end on or after the start.');
  if (Boolean(compareStart) !== Boolean(compareEnd)) throw new BadRequestException('Choose both comparison dates.');
  const previousStart = compareStart ? dashboardDateRange(compareStart).start : new Date(from.start.getTime() - days * DAY);
  const previousEnd = compareEnd ? dashboardDateRange(compareEnd).end : from.start;
  const previousDays = Math.round((previousEnd.getTime() - previousStart.getTime()) / DAY);
  if (previousDays < 1 || previousDays > 3660) throw new BadRequestException('Choose a valid comparison range of up to ten years.');
  return { current: { start: from.start, end: to.end, days }, previous: { start: previousStart, end: previousEnd, days: previousDays } };
}

type Bill = { createdAt: Date; grandTotal: unknown; channel: string; tableSessionId?: string | null };
type Range = ReturnType<typeof financeRanges>['current'];
function summarize(bills: Bill[], range: Range, hourly: boolean) {
  const selected = bills.filter(bill => bill.createdAt >= range.start && bill.createdAt < range.end);
  const buckets = Array.from({ length: hourly ? 24 : range.days }, (_, index) => ({
    date: hourly ? `${indiaDayKey(range.start)} ${String(index).padStart(2, '0')}:00` : indiaDayKey(new Date(range.start.getTime() + index * DAY)),
    revenue: 0, orders: 0, averageOrderValue: 0,
  }));
  const channels = new Map<string, { channel: string; revenue: number; orders: number; averageOrderValue: number }>();
  let cents = 0;
  const counted = new Set<string>();
  let orders = 0;
  for (const bill of selected) {
    const repeat = Boolean(bill.tableSessionId && counted.has(bill.tableSessionId));
    if (bill.tableSessionId) counted.add(bill.tableSessionId);
    if (!repeat) orders++;
    const amount = Math.round(Number(bill.grandTotal) * 100);
    cents += amount;
    const index = hourly ? indiaHour(bill.createdAt) : Math.floor((bill.createdAt.getTime() - range.start.getTime()) / DAY);
    const bucket = buckets[index]!;
    bucket.revenue += amount;
    if (!repeat) bucket.orders++;
    const channel = channels.get(bill.channel) || { channel: bill.channel, revenue: 0, orders: 0, averageOrderValue: 0 };
    channel.revenue += amount;
    if (!repeat) channel.orders++;
    channels.set(bill.channel, channel);
  }
  for (const bucket of buckets) { bucket.revenue /= 100; bucket.averageOrderValue = bucket.orders ? round(bucket.revenue / bucket.orders) : 0; }
  for (const channel of channels.values()) { channel.revenue /= 100; channel.averageOrderValue = round(channel.revenue / channel.orders); }
  return {
    start: indiaDayKey(range.start), end: indiaDayKey(new Date(range.end.getTime() - DAY)), days: range.days,
    revenue: cents / 100, orders, averageOrderValue: orders ? round(cents / 100 / orders) : 0,
    series: buckets, channels: [...channels.values()].sort((a, b) => b.revenue - a.revenue),
  };
}

export function financeAnalytics(bills: Bill[], ranges: ReturnType<typeof financeRanges>) {
  const hourly = ranges.current.days === 1 && ranges.previous.days === 1;
  const current = summarize(bills, ranges.current, hourly);
  const previous = summarize(bills, ranges.previous, hourly);
  const change = (now: number, before: number) => ({ amount: round(now - before), percent: before ? round((now - before) / before * 100) : null });
  return { current, previous, changes: { revenue: change(current.revenue, previous.revenue), orders: change(current.orders, previous.orders), averageOrderValue: change(current.averageOrderValue, previous.averageOrderValue) } };
}
