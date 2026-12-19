import Link from 'next/link';
import { MessageCircleQuestion, PlayCircle } from 'lucide-react';
import { requireUser } from '@/server/auth';
import { listChapters, toPublicChapter } from '@/server/db/chapters';
import { aiEnabled } from '@/server/engine/client';
import PageHeader from '@/components/shell/PageHeader';
import styles from '@/components/story/Story.module.css';

export const metadata = { title: 'My story' };

const years = (c) => (c.startYear ? (c.endYear && c.endYear !== c.startYear ? `${c.startYear}–${c.endYear}` : String(c.startYear)) : '');

export default async function StoryPage() {
  const user = await requireUser();
  const chapters = (await listChapters(user._id.toString())).map(toPublicChapter);
  const written = chapters.filter((c) => c.narrative);

  return (
    <>
      <PageHeader eyebrow='My story' title={user.lifeTitle || `The story of ${user.name}`} intro={`${chapters.length} chapter${chapters.length === 1 ? '' : 's'} so far`} />

      <div className={styles.actions}>
        <Link href='/story/play' className='btn' aria-disabled={!written.length} data-disabled={!written.length}>
          <PlayCircle size={18} aria-hidden /> Play my story
        </Link>
        <Link href='/story/ask' className='btn btn-quiet'>
          <MessageCircleQuestion size={18} aria-hidden /> Ask my story
        </Link>
      </div>

      {!aiEnabled() && (
        <p className={styles.notice}>
          For now your chapters follow the stages of your life and use your own words. Once Story’s AI engine is
          switched on, it rewrites them as one flowing story.
        </p>
      )}

      {chapters.length ? (
        <ol className={styles.chapters}>
          {chapters.map((c, i) => (
            <li key={c.id}>
              <Link href={`/story/${c.id}`} className={`card ${styles.chapter}`}>
                <span className={styles.number}>Chapter {i + 1}</span>
                <h2>{c.title}</h2>
                <span className={styles.meta}>
                  {years(c)}
                  {years(c) && ' · '}
                  {c.momentCount} moment{c.momentCount === 1 ? '' : 's'}
                  {c.locked && ' · locked'}
                  {c.stale && !c.locked && ' · being written'}
                </span>
                {c.narrative && <p className={styles.excerpt}>{c.narrative.slice(0, 220)}…</p>}
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <div className={styles.empty}>
          <p>Your first chapter appears as soon as you answer a question or capture a moment.</p>
          <Link href='/today' className='btn btn-soft'>
            Answer today’s questions
          </Link>
        </div>
      )}
    </>
  );
}
