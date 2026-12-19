import { notFound } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { findChapter, toPublicChapter } from '@/server/db/chapters';
import { listMoments, toPublicMoment } from '@/server/db/moments';
import { aiEnabled } from '@/server/engine/client';
import ChapterView from '@/components/story/ChapterView';

export const metadata = { title: 'Chapter' };

export default async function ChapterPage({ params }) {
  const user = await requireUser();
  const { chapterId } = await params;
  const userId = user._id.toString();
  const chapter = await findChapter(userId, chapterId);
  if (!chapter) notFound();

  const moments = await listMoments(userId, { chapterId, limit: 200 });
  return (
    <ChapterView
      chapter={toPublicChapter(chapter)}
      moments={moments.map(toPublicMoment)}
      aiOn={aiEnabled()}
    />
  );
}
