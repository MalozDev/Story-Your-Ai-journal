import 'server-only';
import { listMoments } from '@/server/db/moments';
import { formatWhen } from '@/lib/dates';
import { aiEnabled, streamReply, textStream } from './client';
import { STORY_PERSONA } from './prompts';

const ASK_SYSTEM = `${STORY_PERSONA}

Right now the person is asking a question about their own past. Answer only from the journal
entries provided. Mention when things happened. If the entries don't contain the answer, say so
kindly and suggest they add that memory. Keep answers short and warm.`;

/** Streams an answer to a question about the person's own story. */
export async function answerFromStory(user, question, history = []) {
  if (!aiEnabled()) {
    return textStream('Asking your story needs the AI engine. Add ANTHROPIC_API_KEY to turn it on.');
  }

  const moments = await listMoments(user._id.toString(), { excludeKind: 'dream', limit: 400 });
  const library = moments
    .reverse()
    .map((m) => `[${formatWhen(m.occurredAt?.toISOString(), m.precision)}] ${m.title ? `${m.title}: ` : ''}${(m.text || m.summary || '').slice(0, 1200)}`)
    .join('\n\n');

  return streamReply({
    system: [
      { type: 'text', text: ASK_SYSTEM },
      // The entries change rarely between questions, so cache them
      { type: 'text', text: `${user.name}'s journal entries:\n\n${library || '(no entries yet)'}`, cache_control: { type: 'ephemeral' } },
    ],
    messages: [...history, { role: 'user', content: question }],
    effort: 'low',
  });
}
