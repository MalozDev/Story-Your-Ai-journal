import { requireUser } from '@/server/auth';
import { listMoments, momentCountsByYear, toPublicMoment } from '@/server/db/moments';
import PageHeader from '@/components/shell/PageHeader';
import LifeMap from '@/components/timeline/LifeMap';
import MomentList from '@/components/entry/MomentList';

export const metadata = { title: 'Timeline' };

export default async function TimelinePage({ searchParams }) {
  const user = await requireUser();
  const userId = user._id.toString();
  const { year: yearParam } = await searchParams;
  const year = Number(yearParam) || null;

  const [counts, moments] = await Promise.all([
    momentCountsByYear(userId),
    listMoments(userId, { excludeKind: 'dream', year, limit: 150 }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow='Timeline'
        title={year ? String(year) : 'Your life so far'}
        intro={year ? undefined : 'Bright years are well told. Quiet years are waiting for you.'}
        back={year ? { href: '/timeline', label: 'Whole life' } : undefined}
      />
      {!year && <LifeMap birthYear={user.birthYear} counts={counts} />}
      <MomentList
        moments={moments.map(toPublicMoment)}
        groupByYear={!year}
        empty={year ? `Nothing from ${year} yet.` : 'Your timeline fills up as you answer questions and capture moments.'}
        emptyAction={year ? { href: `/time-travel?year=${year}`, label: `Travel back to ${year}` } : { href: '/capture', label: 'Capture your first moment' }}
      />
    </>
  );
}
