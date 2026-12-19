'use client';

import { useState, useSyncExternalStore } from 'react';
import { Bell, X } from 'lucide-react';
import { usePush } from '@/components/pwa/usePwa';
import styles from './TodayView.module.css';

const KEY = 'story-nudge-dismissed';
const readDismissed = () => localStorage.getItem(KEY) === '1';

/** A one-time invitation on Today to turn on the daily reminder. */
export default function ReminderNudge() {
  const push = usePush();
  const stored = useSyncExternalStore(() => () => {}, readDismissed, () => true);
  const [dismissed, setDismissed] = useState(false);

  if (stored || dismissed || push.status !== 'off') return null;

  const close = () => {
    localStorage.setItem(KEY, '1');
    setDismissed(true);
  };

  return (
    <aside className={styles.nudge}>
      <Bell size={20} aria-hidden />
      <div>
        <strong>Want a gentle nudge each day?</strong>
        <span>Story will remind you when today’s questions are ready.</span>
      </div>
      <button type='button' className='btn' onClick={async () => (await push.enable()) && close()} disabled={push.busy}>
        Yes
      </button>
      <button type='button' className={styles.close} onClick={close} aria-label='No thanks'>
        <X size={16} aria-hidden />
      </button>
    </aside>
  );
}
