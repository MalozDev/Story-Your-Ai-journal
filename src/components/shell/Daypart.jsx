'use client';

import { useEffect } from 'react';
import { daypart } from '@/lib/dates';

/** Tints the ambient background by the user's local time of day. */
export default function Daypart() {
  useEffect(() => {
    const update = () => {
      document.body.dataset.daypart = daypart(new Date().getHours());
    };
    update();
    const timer = setInterval(update, 10 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  return null;
}
