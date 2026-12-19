// Small date helpers shared by server and client.

/** 'morning' | 'afternoon' | 'evening' | 'night' for an hour 0-23. */
export function daypart(hour) {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

export function greeting(hour) {
  return {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    night: 'Still awake',
  }[daypart(hour)];
}

/** YYYY-MM-DD for "today" in a given IANA timezone. */
export function dayKey(timezone = 'UTC', date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** Hour 0-23 in a given timezone. */
export function hourIn(timezone = 'UTC', date = new Date()) {
  try {
    return Number(
      new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: 'numeric', hourCycle: 'h23' }).format(date),
    );
  } catch {
    return date.getUTCHours();
  }
}

/** Human label for when a moment happened, respecting its precision. */
export function formatWhen(iso, precision = 'day') {
  if (!iso) return 'Some time ago';
  const d = new Date(iso);
  if (precision === 'decade') return `The ${Math.floor(d.getUTCFullYear() / 10) * 10}s`;
  if (precision === 'year') return String(d.getUTCFullYear());
  if (precision === 'month') {
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
