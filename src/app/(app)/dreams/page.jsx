import { requireUser } from '@/server/auth';
import { dreamSymbolCounts, listMoments, toPublicMoment } from '@/server/db/moments';
import PageHeader from '@/components/shell/PageHeader';
import DreamsView from '@/components/entry/DreamsView';

export const metadata = { title: 'Dreams' };

export default async function DreamsPage() {
  const user = await requireUser();
  const userId = user._id.toString();
  const [dreams, symbols] = await Promise.all([
    listMoments(userId, { kind: 'dream', limit: 100 }),
    dreamSymbolCounts(userId),
  ]);

  return (
    <>
      <PageHeader
        back={{ href: '/today', label: 'Today' }}
        eyebrow='Dream journal'
        title='Last night…'
        intro='Catch it before it fades. Dreams stay separate from your life story, but Story notices what keeps coming back.'
      />
      <DreamsView dreams={dreams.map(toPublicMoment)} symbols={symbols.filter((s) => s.count > 1)} />
    </>
  );
}
