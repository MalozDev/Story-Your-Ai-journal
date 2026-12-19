'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { onboardingSchema, settingsSchema } from '@/lib/validation';
import { requireUser } from '@/server/auth';
import { updateUser } from '@/server/db/users';
import { setThemeCookie } from './auth';

export async function completeOnboarding(input) {
  const user = await requireUser({ allowOnboarding: true });
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check your answers.' };

  await updateUser(user._id.toString(), { ...parsed.data, onboarded: true });
  redirect('/today');
}

export async function saveSettings(input) {
  const user = await requireUser();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check your settings.' };

  await updateUser(user._id.toString(), parsed.data);
  await setThemeCookie(parsed.data.theme);
  revalidatePath('/', 'layout');
  return { ok: true };
}
