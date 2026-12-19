import 'server-only';
import { aiEnabled, generateText, streamReply, textStream } from './client';
import { COMPOSE_SYSTEM, REPORT_SYSTEM, TIMETRAVEL_SYSTEM, styleNote } from './prompts';
import { fallbackInterviewLine } from './fallback';

const systemFor = (mode) => (mode === 'report' ? REPORT_SYSTEM : TIMETRAVEL_SYSTEM);

function contextLine(user, mode, focus) {
  const parts = [`You are talking with ${user.name}.`, styleNote(user.questionStyle)];
  if (user.birthYear) parts.push(`They were born in ${user.birthYear}.`);
  if (mode === 'timetravel' && focus) parts.push(`You are travelling back to: ${focus}.`);
  return parts.join(' ');
}

/**
 * The interviewer's next line, streamed. `messages` is the conversation so far,
 * starting and ending with the user (the first user message is a hidden "start").
 */
export function interviewerReply(user, { mode, focus, messages }) {
  if (!aiEnabled()) {
    const userTurns = messages.filter((m) => m.role === 'user').length - 1;
    return textStream(fallbackInterviewLine(mode, focus, userTurns));
  }
  return streamReply({
    system: systemFor(mode),
    messages: [
      { role: 'user', content: `[${contextLine(user, mode, focus)}]\n\n${messages[0].content}` },
      ...messages.slice(1),
    ],
    effort: 'low',
  });
}

/** Turn a finished conversation into one first-person journal entry. */
export async function composeEntry(user, { mode, focus, messages }) {
  const answers = messages.filter((m, i) => m.role === 'user' && i > 0).map((m) => m.content);
  if (!answers.length) return '';
  if (!aiEnabled()) return answers.join('\n\n');

  const transcript = messages
    .slice(1)
    .map((m) => `${m.role === 'user' ? user.name : 'Story'}: ${m.content}`)
    .join('\n');

  const text = await generateText({
    system: COMPOSE_SYSTEM,
    prompt: `${mode === 'report' ? "This was their evening report of today." : `This was a memory interview about ${focus || 'an earlier time in their life'}.`}

Conversation:
${transcript}`,
    effort: 'medium',
    maxTokens: 8000,
  });
  return text || answers.join('\n\n');
}
