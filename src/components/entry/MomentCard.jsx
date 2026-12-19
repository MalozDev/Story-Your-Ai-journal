'use client';

import { useState } from 'react';
import { Mic, Moon, Trash2 } from 'lucide-react';
import { formatWhen } from '@/lib/dates';
import { removeMoment } from '@/server/actions/moments';
import styles from './MomentCard.module.css';

const KIND_LABEL = {
  daily: 'Daily question',
  moment: 'Moment',
  report: 'Day report',
  dream: 'Dream',
  timetravel: 'Time travel',
};

/** One saved moment, with its voice note and photos. */
export default function MomentCard({ moment, onDeleted, compact = false }) {
  const [expanded, setExpanded] = useState(!compact);
  const [deleting, setDeleting] = useState(false);
  const long = moment.text.length > 280;

  const remove = async () => {
    if (!window.confirm('Delete this moment from your story? This cannot be undone.')) return;
    setDeleting(true);
    const result = await removeMoment(moment.id);
    if (result.ok) onDeleted?.(moment.id);
    else setDeleting(false);
  };

  return (
    <article className={`card ${styles.card}`} data-kind={moment.kind} aria-busy={deleting}>
      <header className={styles.header}>
        <span className='eyebrow'>
          {moment.kind === 'dream' && <Moon size={12} aria-hidden />} {KIND_LABEL[moment.kind] ?? 'Moment'} ·{' '}
          {formatWhen(moment.occurredAt, moment.precision)}
        </span>
        <button type='button' className={styles.delete} onClick={remove} aria-label='Delete moment' disabled={deleting}>
          <Trash2 size={15} aria-hidden />
        </button>
      </header>

      {moment.title && <h3 className={styles.title}>{moment.title}</h3>}
      {moment.prompt && !moment.title && <p className={styles.prompt}>{moment.prompt}</p>}

      {moment.text && (
        <p className={`story-text ${styles.text}`} data-clamped={long && !expanded}>
          {moment.text}
        </p>
      )}
      {long && (
        <button type='button' className={styles.more} onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}

      {moment.audio?.url && (
        <div className={styles.audio}>
          <Mic size={14} aria-hidden />
          { }
          <audio controls preload='none' src={moment.audio.url} />
          {!moment.audio.transcribed && <span className={styles.note}>Voice note</span>}
        </div>
      )}

      {moment.photos?.length > 0 && (
        <div className={styles.photos}>
          {moment.photos.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element -- served by Cloudinary
            <img key={p.publicId} src={p.url} alt='' loading='lazy' />
          ))}
        </div>
      )}

      {(moment.people?.length > 0 || moment.symbols?.length > 0 || moment.mood) && (
        <footer className={styles.tags}>
          {moment.mood && <span>{moment.mood}</span>}
          {moment.people?.map((p) => <span key={p}>{p}</span>)}
          {moment.symbols?.map((s) => <span key={s}>{s}</span>)}
        </footer>
      )}
    </article>
  );
}
