import { redirect } from 'next/navigation';
import { getSession } from '@/server/auth';
import Landing from '@/components/landing/Landing';

export default async function HomePage() {
  if (await getSession()) redirect('/today');
  return <Landing />;
}
