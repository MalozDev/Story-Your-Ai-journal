'use server';

import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { momentSchema } from '@/lib/validation';
import { dayKey } from '@/lib/dates';
import { requireUser } from '@/server/auth';
import { userFolder } from '@/server/cloudinary';
import { deleteMoment, findMoment, insertMoment, toPublicMoment } from '@/server/db/moments';
import { markQuestionAnswered } from '@/server/db/questions';
import { noteMomentRemoved } from '@/server/db/chapters';
import { processMoment } from '@/server/engine/analyze';
import { writeChapter } from '@/server/engine/chapters';
import { swapQuestion as swapQuestionInEngine } from '@/server/engine/questions';

function resolveWhen({ when, date, year }) {
  if (when === 'date' && date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { occurredAt: new Date(`${date}T12:00:00Z`), precision: 'day', whenSource: 'user' };
  }
  if (when === 'year' && year) {
    return { occurredAt: new Date(Date.UTC(year, 6, 1)), precision: 'year', whenSource: 'user' };
  }
  return { occurredAt: new Date(), precision: 'day', whenSource: 'today' };
}

/** Saves a moment, then files it into the story in the background. */
export async function saveMoment(input) {
  const user = await requireUser();
  const userId = user._id.toString();

  const parsed = momentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check your entry.' };
  const data = parsed.data;

  // Media must have been uploaded into this user's own Cloudinary folder
  const folder = `${userFolder(userId)}/`;
  const media = [...data.photos, ...(data.audio ? [data.audio] : [])];
  if (media.some((m) => !m.publicId.startsWith(folder))) return { ok: false, error: 'Invalid upload.' };

  const moment = await insertMoment(userId, {
    kind: data.kind,
    text: data.text,
    prompt: data.prompt ?? null,
    photos: data.photos,
    audio: data.audio,
    ...resolveWhen(data),
  });

  if (data.questionId) {
    await markQuestionAnswered(userId, dayKey(user.timezone), data.questionId, moment._id);
  }

  // Analysis and chapter writing can take a while: do it after responding
  after(() => processMoment(userId, moment._id.toString()).catch((e) => console.error('[engine] processMoment', e)));

  revalidatePath('/today');
  return { ok: true, moment: toPublicMoment(moment) };
}

/** Poll target: the moment with whatever the engine has filled in so far. */
export async function getMoment(id) {
  const user = await requireUser();
  return toPublicMoment(await findMoment(user._id.toString(), id));
}

export async function removeMoment(id) {
  const user = await requireUser();
  const userId = user._id.toString();
  const moment = await findMoment(userId, id);
  if (!moment) return { ok: false };

  await deleteMoment(userId, id);
  if (moment.chapterId) {
    await noteMomentRemoved(userId, moment.chapterId);
    after(() => writeChapter(userId, moment.chapterId).catch((e) => console.error('[engine] writeChapter', e)));
  }
  revalidatePath('/timeline');
  return { ok: true };
}

export async function swapQuestion(questionId) {
  const user = await requireUser();
  const item = await swapQuestionInEngine(user, questionId);
  return item ? { ok: true, question: item } : { ok: false };
}
