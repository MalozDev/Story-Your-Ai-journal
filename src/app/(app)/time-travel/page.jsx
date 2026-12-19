import { requireUser } from '@/server/auth';
import PageHeader from '@/components/shell/PageHeader';
import TimeTravel from '@/components/timeline/TimeTravel';

export const metadata = { title: 'Time travel' };

export default async function TimeTravelPage({ searchParams }) {
  const user = await requireUser();
  const { year, focus } = await searchParams;
  const initialFocus = typeof focus === 'string' ? focus.slice(0, 120) : year ? String(Number(year) || '') : '';

  return (
    <>
      <PageHeader
        back={{ href: '/timeline', label: 'Timeline' }}
        eyebrow='Time travel'
        title='Where shall we go?'
        intro='Pick a year, an age or a place. Story will walk you back there with gentle questions.'
      />
      <TimeTravel birthYear={user.birthYear} initialFocus={initialFocus} />
    </>
  );
}
