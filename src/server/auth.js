import 'server-only';
import { redirect } from 'next/navigation';
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { signInSchema } from '@/lib/validation';
import { findUserByEmail, findUserById, touchLastLogin } from '@/server/db/users';

// Email + password sign-in against the `users` collection in MongoDB.
// Sessions are stateless JWT cookies (the Credentials provider requires this).
export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = signInSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await findUserByEmail(parsed.data.email);
        if (!user) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        await touchLastLogin(user._id.toString());
        return { id: user._id.toString(), name: user.name, email: user.email };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (session.user) session.user.id = token.id;
      return session;
    },
  },
});

/** The signed-in user's session, or null. Use in server components and actions. */
export async function getSession() {
  const session = await auth();
  return session?.user?.id ? session : null;
}

/**
 * The signed-in user's session; redirects to /login when there is none.
 * Call it in every protected page: layouts and pages render in parallel, so a
 * check in the layout alone does not stop the page from running.
 */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect('/login');
  return session;
}

/**
 * The signed-in user's full record from MongoDB. Redirects to /login without a
 * session, and to /onboarding until onboarding is done (unless allowed).
 */
export async function requireUser({ allowOnboarding = false } = {}) {
  const session = await requireSession();
  const user = await findUserById(session.user.id);
  if (!user) redirect('/login');
  if (!user.onboarded && !allowOnboarding) redirect('/onboarding');
  return user;
}
