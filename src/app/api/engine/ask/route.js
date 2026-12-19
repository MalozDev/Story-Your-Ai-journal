import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/server/auth';
import { findUserById } from '@/server/db/users';
import { answerFromStory } from '@/server/engine/ask';

const askSchema = z.object({
  question: z.string().trim().min(1).max(1000),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(8000) }))
    .max(20)
    .default([]),
});

// POST /api/engine/ask  { question, history? }
// Streams an answer drawn only from the user's own entries.
export async function POST(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = askSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid question' }, { status: 400 });

  const user = await findUserById(session.user.id);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const stream = await answerFromStory(user, parsed.data.question, parsed.data.history);
  return new Response(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
