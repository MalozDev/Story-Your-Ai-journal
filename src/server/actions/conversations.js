'use server';

import { after } from 'next/server';
import { conversationSchema } from '@/lib/validation';
import { requireUser } from '@/server/auth';
import { insertMoment } from '@/server/db/moments';
import { composeEntry } from '@/server/engine/conversation';
import { processMoment } from '@/server/engine/analyze';

/** Turns a finished report / time-travel conversation into a saved moment. */
export async function finishConversation(input) {
  const user = await requireUser();
  const userId = user._id.toString();

  const parsed = conversationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'This conversation could not be saved.' };
  const { mode, focus } = parsed.data;

  const text = await composeEntry(user, parsed.data);
  if (!text) return { ok: false, error: 'Answer at least one question first.' };

  const year = mode === 'timetravel' ? Number(focus?.match(/\b(19|20)\d{2}\b/)?.[0]) : null;
  const moment = await insertMoment(userId, {
    kind: mode,
    text,
    prompt: mode === 'timetravel' ? `Time travel: ${focus || 'the past'}` : 'Report of my day',
    photos: [],
    audio: null,
    occurredAt: year ? new Date(Date.UTC(year, 6, 1)) : new Date(),
    precision: year ? 'year' : 'day',
    whenSource: year ? 'user' : mode === 'report' ? 'user' : 'today',
  });

  after(() => processMoment(userId, moment._id.toString()).catch((e) => console.error('[engine] processMoment', e)));
  return { ok: true, momentId: moment._id.toString() };
}
