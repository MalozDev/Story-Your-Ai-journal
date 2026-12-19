'use server';

import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { findChapter, updateChapter } from '@/server/db/chapters';
import { writeChapter } from '@/server/engine/chapters';

const editSchema = z.object({
  title: z.string().trim().min(1).max(120),
  narrative: z.string().max(200000),
});

/** Saving your own edits locks the chapter so the engine won't overwrite them. */
export async function saveChapter(id, input) {
  const user = await requireUser();
  const parsed = editSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Please give the chapter a title.' };
  if (!(await findChapter(user._id.toString(), id))) return { ok: false, error: 'Chapter not found.' };

  await updateChapter(user._id.toString(), id, { ...parsed.data, locked: true, stale: false });
  revalidatePath(`/story/${id}`);
  return { ok: true };
}

export async function setChapterLocked(id, locked) {
  const user = await requireUser();
  const userId = user._id.toString();
  if (!(await findChapter(userId, id))) return { ok: false };

  await updateChapter(userId, id, { locked });
  if (!locked) after(() => writeChapter(userId, id).catch((e) => console.error('[engine] writeChapter', e)));
  revalidatePath(`/story/${id}`);
  return { ok: true };
}

export async function rewriteChapter(id) {
  const user = await requireUser();
  const userId = user._id.toString();
  const chapter = await findChapter(userId, id);
  if (!chapter || chapter.locked) return { ok: false };

  await writeChapter(userId, id);
  revalidatePath(`/story/${id}`);
  return { ok: true };
}
