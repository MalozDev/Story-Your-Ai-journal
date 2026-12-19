import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import styles from './PageHeader.module.css';

export default function PageHeader({ eyebrow, title, intro, back }) {
  return (
    <header className={styles.header}>
      {back && (
        <Link href={back.href} className={styles.back}>
          <ChevronLeft size={18} aria-hidden /> {back.label}
        </Link>
      )}
      {eyebrow && <p className='eyebrow'>{eyebrow}</p>}
      <h1 className={styles.title}>{title}</h1>
      {intro && <p className={styles.intro}>{intro}</p>}
    </header>
  );
}
