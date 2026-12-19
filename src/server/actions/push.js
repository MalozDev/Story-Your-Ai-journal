'use server';

import { headers } from 'next/headers';
import { pushSubscriptionSchema, remindersSchema } from '@/lib/validation';
import { requireUser } from '@/server/auth';
import { updateUser } from '@/server/db/users';
import { deletePushSubscription, savePushSubscription } from '@/server/db/push';
import { notifyUser, pushEnabled } from '@/server/push';

export async function subscribeToPush(subscription) {
  const user = await requireUser();
  if (!pushEnabled()) return { ok: false, error: 'Notifications are not set up on this server yet.' };
  const parsed = pushSubscriptionSchema.safeParse(subscription);
  if (!parsed.success) return { ok: false, error: 'This browser sent an invalid subscription.' };

  const userAgent = (await headers()).get('user-agent') ?? '';
  await savePushSubscription(user._id, parsed.data, userAgent);
  return { ok: true };
}

export async function unsubscribeFromPush(endpoint) {
  const user = await requireUser();
  if (typeof endpoint === 'string' && endpoint) await deletePushSubscription(user._id, endpoint);
  return { ok: true };
}

export async function saveReminders(input) {
  const user = await requireUser();
  const parsed = remindersSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Please check the reminder times.' };
  await updateUser(user._id.toString(), { reminders: parsed.data });
  return { ok: true };
}

export async function sendTestNotification() {
  const user = await requireUser();
  const delivered = await notifyUser(user._id, {
    title: 'Story is with you',
    body: 'This is how your daily nudge will look.',
    url: '/today',
    tag: 'story-test',
  });
  return delivered ? { ok: true } : { ok: false, error: 'No device received it. Try turning notifications off and on again.' };
}
