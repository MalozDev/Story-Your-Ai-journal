'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, LockOpen, PenLine, RefreshCw } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import MomentList from '@/components/entry/MomentList';
import { rewriteChapter, saveChapter, setChapterLocked } from '@/server/actions/chapters';
import styles from './ChapterView.module.css';

/** Read a chapter; edit it (which locks it), lock/unlock it, or ask Story to rewrite it. */
export default function ChapterView({ chapter, moments, aiOn }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(chapter.title);
  const [narrative, setNarrative] = useState(chapter.narrative);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  const run = async (name, fn) => {
    setBusy(name);
    setError('');
    const result = await fn();
    setBusy(null);
    if (result && !result.ok) setError(result.error || 'Something went wrong.');
    else {
      setEditing(false);
      router.refresh();
    }
  };

  return (
    <>
      <PageHeader back={{ href: '/story', label: 'My story' }} eyebrow={years(chapter)} title={chapter.title} />

      <div className={styles.toolbar}>
        <button type='button' className='btn btn-quiet' onClick={() => setEditing((v) => !v)}>
          <PenLine size={16} aria-hidden /> {editing ? 'Cancel' : 'Edit'}
        </button>
        <button
          type='button'
          className='btn btn-quiet'
          onClick={() => run('lock', () => setChapterLocked(chapter.id, !chapter.locked))}
          disabled={busy === 'lock'}
        >
          {chapter.locked ? <LockOpen size={16} aria-hidden /> : <Lock size={16} aria-hidden />}
          {chapter.locked ? 'Let Story update it' : 'Lock chapter'}
        </button>
        {aiOn && !chapter.locked && (
          <button type='button' className='btn btn-quiet' onClick={() => run('rewrite', () => rewriteChapter(chapter.id))} disabled={Boolean(busy)}>
            <RefreshCw size={16} aria-hidden className={busy === 'rewrite' ? styles.spin : undefined} />
            {busy === 'rewrite' ? 'Rewriting…' : 'Rewrite'}
          </button>
        )}
      </div>

      {chapter.locked && !editing && <p className={styles.locked}>Locked: Story won’t change this chapter. New moments are still added below.</p>}
      {error && <p className='error-text'>{error}</p>}

      {editing ? (
        <form
          className={styles.editor}
          onSubmit={(e) => {
            e.preventDefault();
            run('save', () => saveChapter(chapter.id, { title, narrative }));
          }}
        >
          <input className='input' value={title} onChange={(e) => setTitle(e.target.value)} aria-label='Chapter title' />
          <textarea className={`input ${styles.textarea}`} value={narrative} onChange={(e) => setNarrative(e.target.value)} aria-label='Chapter text' />
          <p className={styles.hint}>Saving your edits locks the chapter so Story keeps your words.</p>
          <button type='submit' className='btn' disabled={busy === 'save'}>
            {busy === 'save' ? 'Saving…' : 'Save chapter'}
          </button>
        </form>
      ) : chapter.narrative ? (
        <article className={`story-text ${styles.narrative}`}>{chapter.narrative}</article>
      ) : (
        <p className={styles.pending}>{aiOn ? 'Story is writing this chapter from your moments…' : 'This chapter will be written once Story’s AI engine is on.'}</p>
      )}

      <h2 className={styles.momentsTitle}>Moments in this chapter</h2>
      <MomentList moments={moments} empty='No moments in this chapter.' />
    </>
  );
}

function years(c) {
  if (!c.startYear) return 'Chapter';
  return c.endYear && c.endYear !== c.startYear ? `${c.startYear}–${c.endYear}` : String(c.startYear);
}
