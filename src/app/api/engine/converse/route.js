import { NextResponse } from 'next/server';
import { conversationSchema } from '@/lib/validation';
import { getSession } from '@/server/auth';
import { findUserById } from '@/server/db/users';
import { interviewerReply } from '@/server/engine/conversation';

// POST /api/engine/converse  { mode, focus?, messages }
// Streams the interviewer's next line for "Report my day" and "Time travel".
export async function POST(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = conversationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid conversation' }, { status: 400 });

  const user = await findUserById(session.user.id);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  return new Response(interviewerReply(user, parsed.data), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
