'use server';

import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { signUpSchema } from '@/lib/validation';
import { THEME_COOKIE, themeForGender } from '@/lib/themes';
import { createUser, findUserByEmail, findUserById } from '@/server/db/users';
import { getSession, signOut } from '@/server/auth';

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function setThemeCookie(theme) {
  (await cookies()).set(THEME_COOKIE, theme, { path: '/', maxAge: ONE_YEAR, sameSite: 'lax' });
}

/**
 * Creates the account in one step. The client signs in right after with the
 * same credentials (next-auth/react `signIn`), which sets the session cookie.
 * @returns {Promise<{ ok: true } | { ok: false, error: string, field?: string }>}
 */
export async function registerUser(input) {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue?.message ?? 'Please check your details.', field: issue?.path?.[0] };
  }

  const { password, ...profile } = parsed.data;

  if (await findUserByEmail(profile.email)) {
    return { ok: false, field: 'email', error: 'This email already has a story. Try signing in.' };
  }

  // Gender only suggests a journal template; it can be changed in settings
  const theme = themeForGender(profile.gender);

  try {
    await createUser({
      ...profile,
      theme,
      timezone: profile.timezone || 'UTC',
      questionStyle: 'gentle',
      passwordHash: await bcrypt.hash(password, 12),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return { ok: false, field: 'email', error: 'This email already has a story. Try signing in.' };
    }
    console.error('Registration failed:', error);
    return { ok: false, error: 'Something went wrong. Please try again.' };
  }

  await setThemeCookie(theme);
  return { ok: true };
}

/** After sign-in: align the theme cookie with the account's template. */
export async function syncThemeCookie() {
  const session = await getSession();
  if (!session) return;
  const user = await findUserById(session.user.id);
  if (user?.theme) await setThemeCookie(user.theme);
}

export async function logoutUser() {
  await signOut({ redirectTo: '/' });
}
