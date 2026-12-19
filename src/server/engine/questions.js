import 'server-only';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { momentCountsByYear, recentMoments } from '@/server/db/moments';
import { findDailyQuestions, replaceQuestion, saveDailyQuestions } from '@/server/db/questions';
import { dayKey } from '@/lib/dates';
import { aiEnabled, generateStructured } from './client';
import { QUESTIONS_SYSTEM, styleNote } from './prompts';
import { fallbackQuestion, fallbackQuestions } from './fallback';

const QuestionSchema = z.object({
  text: z.string(),
  kind: z.enum(['today', 'gap', 'thread']),
  focusYear: z.number().int().nullable(),
});
const QuestionsSchema = z.object({ questions: z.array(QuestionSchema) });

/** Years of the person's life with no entries yet (oldest first, max 12). */
async function emptyYears(user) {
  if (!user.birthYear) return [];
  const counts = await momentCountsByYear(user._id.toString());
  const now = new Date().getFullYear();
  const years = [];
  for (let y = user.birthYear + 3; y <= now; y += 1) if (!counts[y]) years.push(y);
  return years.slice(0, 12);
}

async function context(user) {
  const userId = user._id.toString();
  const [recent, empty] = await Promise.all([recentMoments(userId, 12), emptyYears(user)]);
  const recentText = recent
    .map((m) => `- ${m.createdAt.toISOString().slice(0, 10)} [${m.kind}] ${m.prompt ? `Q: "${m.prompt}" ` : ''}${m.summary || (m.text || '').slice(0, 160)}`)
    .join('\n');
  return { recentText, empty };
}

const withIds = (items) => items.map((q) => ({ id: randomUUID().slice(0, 8), ...q, momentId: null }));

/** Today's questions for this user, generated once per day in their timezone. */
export async function getTodayQuestions(user) {
  const userId = user._id.toString();
  const day = dayKey(user.timezone);
  const existing = await findDailyQuestions(userId, day);
  if (existing) return { day, items: existing.items };

  const { recentText, empty } = await context(user);
  let items = null;

  if (aiEnabled()) {
    try {
      const result = await generateStructured({
        system: QUESTIONS_SYSTEM,
        prompt: `Person: ${user.name}${user.birthYear ? `, born ${user.birthYear}` : ''}. Today is ${day}.
Question style: ${styleNote(user.questionStyle)}
Years of their life with no entries yet: ${empty.join(', ') || 'unknown (no birth year) or none'}
Open threads: ${(user.story?.threads ?? []).join(' | ') || 'none yet'}
Recent entries and questions (do not repeat these):
${recentText || '(nothing yet: this is their first day, so keep it inviting)'}

Return exactly 3 questions: one "today", one "gap" (set focusYear to the year it is about), one "thread"
(if there are no threads yet, make it a classic life-story question instead).`,
        schema: QuestionsSchema,
        effort: 'low',
        maxTokens: 4000,
      });
      if (result?.questions?.length) items = result.questions.slice(0, 3);
    } catch (error) {
      console.error('[engine] daily questions failed, using fallback:', error);
    }
  }

  items ??= fallbackQuestions(day, { emptyYears: empty });
  const saved = await saveDailyQuestions(userId, day, withIds(items));
  return { day, items: saved.items };
}

/** "Ask me something else": replace one of today's questions. */
export async function swapQuestion(user, questionId) {
  const userId = user._id.toString();
  const day = dayKey(user.timezone);
  const today = await findDailyQuestions(userId, day);
  const current = today?.items.find((q) => q.id === questionId);
  if (!current || current.momentId) return null;

  let next = null;
  if (aiEnabled()) {
    try {
      const { recentText, empty } = await context(user);
      const result = await generateStructured({
        system: QUESTIONS_SYSTEM,
        prompt: `Person: ${user.name}. Today is ${day}. Style: ${styleNote(user.questionStyle)}
They skipped this ${current.kind} question: "${current.text}". Offer a different ${current.kind} question.
Empty years: ${empty.join(', ') || 'unknown'}. Threads: ${(user.story?.threads ?? []).join(' | ') || 'none'}
Do not repeat: ${today.items.map((q) => `"${q.text}"`).join(', ')}
Recent entries:\n${recentText || '(none)'}
Return exactly 1 question.`,
        schema: QuestionsSchema,
        effort: 'low',
        maxTokens: 2000,
      });
      next = result?.questions?.[0] ?? null;
    } catch (error) {
      console.error('[engine] swap question failed, using fallback:', error);
    }
  }

  const index = today.items.findIndex((q) => q.id === questionId);
  const [item] = withIds([next ?? fallbackQuestion(day, index + today.items.length)]);
  await replaceQuestion(userId, day, questionId, item);
  return item;
}
