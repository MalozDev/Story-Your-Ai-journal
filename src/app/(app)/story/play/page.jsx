import { requireUser } from '@/server/auth';
import { listChapters } from '@/server/db/chapters';
import { listMoments } from '@/server/db/moments';
import StoryPlayer from '@/components/story/StoryPlayer';

export const metadata = { title: 'Play my story' };

/** Builds the slides: a title card, then each chapter's paragraphs with its photos. */
export default async function PlayPage({ searchParams }) {
  const user = await requireUser();
  const userId = user._id.toString();
  const { chapter: onlyChapter } = await searchParams;

  const chapters = (await listChapters(userId)).filter(
    (c) => c.narrative && (!onlyChapter || c._id.toString() === onlyChapter),
  );

  const slides = [{ type: 'cover', title: user.lifeTitle || `The story of ${user.name}`, subtitle: user.name }];

  for (const [index, chapter] of chapters.entries()) {
    const moments = await listMoments(userId, { chapterId: chapter._id, limit: 200 });
    const photos = moments.flatMap((m) => m.photos ?? []).map((p) => p.url);
    const years =
      chapter.startYear && chapter.endYear && chapter.endYear !== chapter.startYear
        ? `${chapter.startYear}–${chapter.endYear}`
        : chapter.startYear ?? '';

    slides.push({ type: 'chapter', number: index + 1, title: chapter.title, years: String(years) });
    const paragraphs = chapter.narrative.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    paragraphs.forEach((text, i) => {
      slides.push({ type: 'text', text, photo: photos.length ? photos[i % photos.length] : null });
    });
  }

  slides.push({ type: 'end', title: 'To be continued…', subtitle: 'Your story is still being written.' });

  return <StoryPlayer slides={slides} />;
}
