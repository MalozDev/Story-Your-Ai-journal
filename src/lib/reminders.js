// Daily reminder preferences, shared by the server and the settings screen.

export const DEFAULT_REMINDERS = {
  morning: { on: true, hour: 8 }, // "Today's questions are ready"
  evening: { on: true, hour: 20 }, // "How was today?" (only if nothing was written)
};

export const REMINDER_KINDS = ['morning', 'evening'];

/** Fills in defaults so older user documents always have a full shape. */
export function normalizeReminders(value) {
  const out = {};
  for (const kind of REMINDER_KINDS) {
    const v = value?.[kind] ?? {};
    out[kind] = {
      on: typeof v.on === 'boolean' ? v.on : DEFAULT_REMINDERS[kind].on,
      hour: Number.isInteger(v.hour) && v.hour >= 0 && v.hour <= 23 ? v.hour : DEFAULT_REMINDERS[kind].hour,
    };
  }
  return out;
}

/** "8:00 AM" style label for an hour 0-23. */
export const hourLabel = (hour) =>
  new Date(Date.UTC(2000, 0, 1, hour)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
