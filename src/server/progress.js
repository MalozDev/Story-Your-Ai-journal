import 'server-only';
import { countMoments, entryDays, momentCountsByYear } from '@/server/db/moments';

const DAY = 24 * 60 * 60 * 1000;

/** Consecutive days with an entry, counting back from today (or yesterday). */
function streakFrom(days) {
  if (!days.length) return 0;
  const set = new Set(days);
  const today = new Date();
  let cursor = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (!set.has(new Date(cursor).toISOString().slice(0, 10))) cursor -= DAY; // today not written yet
  let streak = 0;
  while (set.has(new Date(cursor).toISOString().slice(0, 10))) {
    streak += 1;
    cursor -= DAY;
  }
  return streak;
}

/** Streak, entry count and how much of the person's life the story covers. */
export async function getProgress(user) {
  const userId = user._id.toString();
  const [days, total, byYear] = await Promise.all([entryDays(userId), countMoments(userId), momentCountsByYear(userId)]);

  let coverage = null;
  if (user.birthYear) {
    const now = new Date().getFullYear();
    const first = Math.min(user.birthYear + 3, now); // earliest years nobody remembers
    const years = now - first + 1;
    let covered = 0;
    for (let y = first; y <= now; y += 1) if (byYear[y]) covered += 1;
    coverage = { covered, years, percent: Math.round((covered / years) * 100) };
  }

  return { streak: streakFrom(days), total, coverage };
}
