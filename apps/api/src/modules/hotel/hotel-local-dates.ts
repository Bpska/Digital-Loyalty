const dayKeyFormat = (timeZone: string) => new Intl.DateTimeFormat('en-CA', {
  timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function hotelDateKey(date: Date, timeZone: string): string {
  return dayKeyFormat(timeZone).format(date);
}

export function shiftHotelDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const shifted = new Date(Date.UTC(year!, month! - 1, day! + days));
  return shifted.toISOString().slice(0, 10);
}

export function hotelLocalMidnight(dateKey: string, timeZone: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  const target = Date.UTC(year!, month! - 1, day!);
  let instant = target;
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = Object.fromEntries(format.formatToParts(new Date(instant)).map(part => [part.type, part.value]));
    const represented = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
    const adjustment = target - represented;
    instant += adjustment;
    if (adjustment === 0) break;
  }
  return new Date(instant);
}

export function hotelDayWindow(now: Date, timeZone: string) {
  const today = hotelDateKey(now, timeZone);
  const todayStart = hotelLocalMidnight(today, timeZone);
  const tomorrow = shiftHotelDateKey(today, 1);
  const tomorrowStart = hotelLocalMidnight(tomorrow, timeZone);
  const weekday = new Date(`${today}T00:00:00.000Z`).getUTCDay();
  const daysSinceMonday = (weekday + 6) % 7;
  const weekStartKey = shiftHotelDateKey(today, -daysSinceMonday);
  return {
    today,
    startOfToday: todayStart,
    endOfToday: new Date(tomorrowStart.getTime() - 1),
    startOfTomorrow: tomorrowStart,
    startOfWeek: hotelLocalMidnight(weekStartKey, timeZone),
  };
}
