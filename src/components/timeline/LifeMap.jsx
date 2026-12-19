import Link from 'next/link';
import styles from './LifeMap.module.css';

/**
 * One tile per year of the person's life. The more memories a year holds,
 * the brighter it glows. Empty years link to time travel.
 */
export default function LifeMap({ birthYear, counts }) {
  const now = new Date().getFullYear();
  const known = Object.keys(counts).map(Number);
  const first = birthYear ?? (known.length ? Math.min(...known) : now);
  const years = [];
  for (let y = first; y <= now; y += 1) years.push(y);

  const max = Math.max(1, ...Object.values(counts));
  const level = (n) => (!n ? 0 : Math.min(4, Math.ceil((n / max) * 4)));

  return (
    <section className={styles.map} aria-label='Life map'>
      <div className={styles.grid}>
        {years.map((year) => {
          const n = counts[year] ?? 0;
          const age = birthYear ? year - birthYear : null;
          return (
            <Link
              key={year}
              href={n ? `/timeline?year=${year}` : `/time-travel?year=${year}`}
              className={styles.year}
              data-level={level(n)}
              title={`${year}${age !== null ? ` · age ${age}` : ''} · ${n ? `${n} memor${n === 1 ? 'y' : 'ies'}` : 'no memories yet: travel back'}`}
            >
              <span className={styles.label}>{age !== null && age % 5 === 0 ? age : ''}</span>
            </Link>
          );
        })}
      </div>
      <div className={styles.legend}>
        <span>{first}</span>
        <span className={styles.scale} aria-hidden>
          {[0, 1, 2, 3, 4].map((l) => (
            <i key={l} data-level={l} />
          ))}
        </span>
        <span>{now}</span>
      </div>
      {!birthYear && (
        <p className={styles.hint}>
          Add your birth year in <Link href='/me'>Me</Link> to see your whole life here.
        </p>
      )}
    </section>
  );
}
