import { NextResponse } from 'next/server';
import { sendDueReminders } from '@/server/reminders';
import { pushEnabled } from '@/server/push';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Called every hour by a scheduler (GitHub Actions or Vercel Cron) with
 * `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!pushEnabled()) return NextResponse.json({ error: 'Push is not configured' }, { status: 503 });

  const summary = await sendDueReminders();
  return NextResponse.json({ ok: true, ...summary });
}
