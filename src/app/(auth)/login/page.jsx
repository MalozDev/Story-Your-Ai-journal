import { redirect } from 'next/navigation';
import { getSession } from '@/server/auth';
import LoginForm from '@/components/auth/LoginForm';

export const metadata = { title: 'Sign in' };

export default async function LoginPage() {
  if (await getSession()) redirect('/today');
  return <LoginForm />;
}
