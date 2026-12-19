import 'server-only';
import { findUserById } from '@/server/db/users';
import { listMoments } from '@/server/db/moments';
import { findChapter, updateChapter } from '@/server/db/chapters';
import { formatWhen } from '@/lib/dates';
import { aiEnabled, generateText } from './client';
import { CHAPTER_SYSTEM } from './prompts';
import { fallbackNarrative } from './fallback';

const MAX_MOMENTS = 120;

/** (Re)writes one chapter's narrative from its moments, unless it is locked. */
export async function writeChapter(userId, chapterId) {
  const [user, chapter] = await Promise.all([findUserById(userId), findChapter(userId, chapterId)]);
  if (!user || !chapter || chapter.locked) return;

  const moments = (await listMoments(userId, { chapterId, limit: MAX_MOMENTS })).reverse();
  if (!moments.length) {
    await updateChapter(userId, chapterId, { narrative: '', stale: false, momentCount: 0 });
    return;
  }

  if (!aiEnabled()) {
    await updateChapter(userId, chapterId, { narrative: fallbackNarrative(moments), stale: false, momentCount: moments.length });
    return;
  }

  const entries = moments
    .map((m) => {
      const when = formatWhen(m.occurredAt?.toISOString(), m.precision);
      const question = m.prompt ? `(answering "${m.prompt}")\n` : '';
      return `### ${when}${m.title ? `: ${m.title}` : ''}\n${question}${m.text || m.summary || '(a voice note without transcript)'}`;
    })
    .join('\n\n');

  const prompt = `Write the chapter "${chapter.title}" of ${user.name}'s life story${
    user.lifeTitle ? `, which they call "${user.lifeTitle}"` : ''
  }.

${chapter.narrative ? `The previous version of this chapter (keep what still fits, weave in the new material):\n"""\n${chapter.narrative}\n"""\n\n` : ''}Their journal entries for this chapter, oldest first:

${entries}`;

  const narrative = await generateText({ system: CHAPTER_SYSTEM, prompt, effort: 'high' });
  if (!narrative) return;

  await updateChapter(userId, chapterId, { narrative, stale: false, momentCount: moments.length });
}
