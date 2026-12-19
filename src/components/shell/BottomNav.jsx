'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, CalendarHeart, CircleUserRound, History, Plus } from 'lucide-react';
import styles from './BottomNav.module.css';

const ITEMS = [
  { href: '/today', label: 'Today', icon: CalendarHeart },
  { href: '/timeline', label: 'Timeline', icon: History },
  { href: '/capture', label: 'Capture', icon: Plus, primary: true },
  { href: '/story', label: 'Story', icon: BookOpen },
  { href: '/me', label: 'Me', icon: CircleUserRound },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className={styles.nav} aria-label='Main'>
      {ITEMS.map(({ href, label, icon: Icon, primary }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={primary ? styles.primary : styles.item}
            data-active={active}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={primary ? 26 : 21} aria-hidden strokeWidth={primary ? 2.2 : 1.8} />
            <span className={primary ? 'visually-hidden' : styles.label}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
