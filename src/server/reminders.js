import 'server-only';
import { ObjectId } from 'mongodb';
import { getDb } from '@/server/db/mongodb';
import { subscribedUserIds } from '@/server/db/push';
import { getTodayQuestions } from '@/server/engine/questions';
import { notifyUser } from '@/server/push';
import { dayKey, hourIn } from '@/lib/dates';
import { normalizeReminders } from '@/lib/reminders';

/** Has the user written anything since the start of their local day? */
async function wroteToday(db, user, today) {
  const latest = await db
    .collection('moments')
    .find({ userId: user._id, kind: { $ne: 'dream' } }, { projection: { createdAt: 1 } })
    .sort({ createdAt: -1 })
    .limit(1)
    .next();
  return Boolean(latest && dayKey(user.timezone, latest.createdAt) === today);
}

async function morningMessage(user) {
  try {
    const { items } = await getTodayQuestions(user);
    const question = items.find((q) => !q.momentId) ?? items[0];
    if (question) return { title: 'Today’s page is ready', body: question.text };
  } catch (error) {
    console.error('Could not prepare questions for reminder', error);
  }
  return { title: 'Today’s page is ready', body: 'Three small questions are waiting for you.' };
}

/**
 * Sends every reminder that is due this hour in each user's own time zone.
 * Safe to run more than once an hour: each reminder is sent at most once a day.
 */
export async function sendDueReminders(now = new Date()) {
  const db = await getDb();
  const users = db.collection('users');
  const ids = await subscribedUserIds();
  const summary = { users: ids.length, morning: 0, evening: 0 };

  for (const id of ids) {
    const user = await users.findOne({ _id: new ObjectId(id) });
    if (!user?.onboarded) continue;

    const reminders = normalizeReminders(user.reminders);
    const hour = hourIn(user.timezone, now);
    const today = dayKey(user.timezone, now);
    const sent = user.reminderLog ?? {};

    for (const kind of ['morning', 'evening']) {
      const r = reminders[kind];
      if (!r.on || r.hour !== hour || sent[kind] === today) continue;

      // Claim the slot first so overlapping runs never double-send
      const claim = await users.updateOne(
        { _id: user._id, [`reminderLog.${kind}`]: { $ne: today } },
        { $set: { [`reminderLog.${kind}`]: today } },
      );
      if (!claim.modifiedCount) continue;

      let message;
      if (kind === 'morning') {
        message = { ...(await morningMessage(user)), url: '/today', tag: 'story-morning' };
      } else {
        if (await wroteToday(db, user, today)) continue; // already wrote, no nagging
        message = { title: `How was today, ${user.name}?`, body: 'Tell Story about it in two minutes.', url: '/report', tag: 'story-evening' };
      }

      if (await notifyUser(user._id, message)) summary[kind] += 1;
    }
  }
  return summary;
}
