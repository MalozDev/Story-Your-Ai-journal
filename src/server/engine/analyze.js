import 'server-only';
import { z } from 'zod';
import { findUserById, setStoryThreads } from '@/server/db/users';
import { findMoment, updateMoment } from '@/server/db/moments';
import { createChapter, listChapters, noteMomentAdded } from '@/server/db/chapters';
import { aiEnabled, generateStructured } from './client';
import { ANALYZE_SYSTEM, DREAM_NOTE } from './prompts';
import { writeChapter } from './chapters';
import { lifeStageChapter } from './fallback';

const AnalysisSchema = z.object({
  title: z.string().describe('A short, evocative title for the entry, 2-6 words'),
  summary: z.string().describe('One sentence summary in third person'),
  occurred: z.object({
    year: z.number().int().nullable(),
    month: z.number().int().nullable(),
    day: z.number().int().nullable(),
    precision: z.enum(['day', 'month', 'year', 'decade']),
  }),
  people: z.array(z.string()).describe('Names or roles of people in the entry'),
  places: z.array(z.string()),
  mood: z.string().nullable().describe('One word for the main feeling, or null'),
  themes: z.array(z.string()).describe('Up to 4 short lowercase themes'),
  symbols: z.array(z.string()).describe('Dream symbols; empty for non-dreams'),
  chapter: z.object({
    existingChapterId: z.string().nullable(),
    newTitle: z.string().nullable(),
    newStartYear: z.number().int().nullable(),
    newEndYear: z.number().int().nullable(),
  }),
  followUps: z.array(z.string()).describe('0-2 short questions that would deepen THIS entry'),
  threads: z
    .array(z.string())
    .describe('Updated list (max 8) of open threads worth asking about later, most important first'),
});

const describeWhen = (m) =>
  m.whenSource === 'user'
    ? `The person said this happened: ${m.occurredAt.toISOString().slice(0, 10)} (precision: ${m.precision}). Keep it.`
    : `The person wrote this on ${m.createdAt.toISOString().slice(0, 10)}. If the text clearly describes an earlier time, estimate when; otherwise use that date.`;

/**
 * Files a freshly saved moment into the life story: extracts details, picks or
 * creates its chapter, updates open threads, then rewrites that chapter.
 * Runs after the response is sent (see `after()` in the server actions).
 */
export async function processMoment(userId, momentId) {
  if (!aiEnabled()) return fileByLifeStage(userId, momentId);

  const [user, moment, chapters] = await Promise.all([
    findUserById(userId),
    findMoment(userId, momentId),
    listChapters(userId),
  ]);
  if (!user || !moment) return;

  const isDream = moment.kind === 'dream';
  const chapterList = chapters
    .map((c) => `- id ${c._id}: "${c.title}" (${c.startYear ?? '?'}–${c.endYear ?? '?'})`)
    .join('\n');

  const prompt = `About the person: ${user.name}${user.birthYear ? `, born ${user.birthYear}` : ''}.
${user.lifeTitle ? `They call their life story "${user.lifeTitle}".` : ''}

Existing chapters:
${chapterList || '(none yet)'}

Open threads so far:
${(user.story?.threads ?? []).map((t) => `- ${t}`).join('\n') || '(none)'}

New entry (kind: ${moment.kind}${moment.prompt ? `, answering: "${moment.prompt}"` : ''}):
${describeWhen(moment)}
${moment.audio && !moment.audio.transcribed ? 'The person also attached a voice recording that has no transcript.' : ''}
"""
${moment.text || '(no text, only media)'}
"""

${isDream ? DREAM_NOTE : `Chapter: pick an existing chapter id if this entry belongs to that period of life; otherwise
propose a new chapter title (a life period, not a single event) with its approximate years.`}
Remove threads this entry has now answered.`;

  const analysis = await generateStructured({
    system: ANALYZE_SYSTEM,
    prompt,
    schema: AnalysisSchema,
    effort: 'medium',
  });
  if (!analysis) {
    await updateMoment(userId, momentId, { processed: true });
    return;
  }

  const fields = {
    title: analysis.title,
    summary: analysis.summary,
    people: analysis.people.slice(0, 12),
    places: analysis.places.slice(0, 8),
    mood: analysis.mood,
    themes: analysis.themes.slice(0, 4),
    symbols: isDream ? analysis.symbols.slice(0, 12) : [],
    followUps: analysis.followUps.slice(0, 2),
    processed: true,
  };

  // Only refine the date when the person didn't set it themselves
  const { year, month, day, precision } = analysis.occurred;
  if (moment.whenSource !== 'user' && year) {
    fields.occurredAt = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
    fields.precision = precision;
  }
  const occurredYear = (fields.occurredAt ?? moment.occurredAt)?.getUTCFullYear();

  let chapterId = null;
  if (!isDream) {
    const { existingChapterId, newTitle, newStartYear, newEndYear } = analysis.chapter;
    const existing = chapters.find((c) => c._id.toString() === existingChapterId);
    if (existing) {
      chapterId = existing._id;
    } else if (newTitle) {
      const created = await createChapter(userId, {
        title: newTitle,
        startYear: newStartYear ?? occurredYear,
        endYear: newEndYear ?? occurredYear,
      });
      chapterId = created._id;
    }
    if (chapterId) {
      fields.chapterId = chapterId;
      await noteMomentAdded(userId, chapterId, occurredYear);
    }
  }

  await updateMoment(userId, momentId, fields);
  await setStoryThreads(userId, analysis.threads);

  if (chapterId) await writeChapter(userId, chapterId);
}

/** No AI engine: file the moment into a life-stage chapter so the story still grows. */
async function fileByLifeStage(userId, momentId) {
  const [user, moment] = await Promise.all([findUserById(userId), findMoment(userId, momentId)]);
  if (!user || !moment) return;
  if (moment.kind === 'dream' || moment.chapterId) {
    await updateMoment(userId, momentId, { processed: true });
    return;
  }

  const year = (moment.occurredAt ?? moment.createdAt).getUTCFullYear();
  const stage = lifeStageChapter(year, user.birthYear);
  const chapters = await listChapters(userId);
  const chapter =
    chapters.find((c) => c.title === stage.title && !c.locked) ??
    (await createChapter(userId, stage));

  await noteMomentAdded(userId, chapter._id, year);
  await updateMoment(userId, momentId, { chapterId: chapter._id, processed: true });
  await writeChapter(userId, chapter._id);
}
