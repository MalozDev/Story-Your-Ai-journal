import { redirect } from 'next/navigation';
import { getSession } from '@/server/auth';
import SignUpForm from '@/components/auth/SignUpForm';

export const metadata = { title: 'Start your story' };

export default async function SignUpPage() {
  if (await getSession()) redirect('/today');
  return <SignUpForm />;
}
