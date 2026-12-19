'use client';

import { useState } from 'react';
import Link from 'next/link';
import MomentCard from './MomentCard';
import styles from './MomentList.module.css';

const yearOf = (m) => (m.occurredAt ? new Date(m.occurredAt).getUTCFullYear() : 'Undated');

export default function MomentList({ moments: initial, groupByYear = false, empty, emptyAction }) {
  const [moments, setMoments] = useState(initial);
  const remove = (id) => setMoments((ms) => ms.filter((m) => m.id !== id));

  if (!moments.length) {
    return (
      <div className={styles.empty}>
        <p>{empty}</p>
        {emptyAction && (
          <Link href={emptyAction.href} className='btn btn-soft'>
            {emptyAction.label}
          </Link>
        )}
      </div>
    );
  }

  if (!groupByYear) {
    return (
      <div className={styles.list}>
        {moments.map((m) => (
          <MomentCard key={m.id} moment={m} compact onDeleted={remove} />
        ))}
      </div>
    );
  }

  const groups = [];
  for (const m of moments) {
    const year = yearOf(m);
    const last = groups.at(-1);
    if (last?.year === year) last.items.push(m);
    else groups.push({ year, items: [m] });
  }

  return (
    <div className={styles.list}>
      {groups.map((g) => (
        <section key={g.year} className={styles.group}>
          <h2 className={styles.year}>
            <Link href={`/timeline?year=${g.year}`}>{g.year}</Link>
          </h2>
          {g.items.map((m) => (
            <MomentCard key={m.id} moment={m} compact onDeleted={remove} />
          ))}
        </section>
      ))}
    </div>
  );
}
