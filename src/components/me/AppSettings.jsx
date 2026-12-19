'use client';

import { useState } from 'react';
import { Bell, BellOff, Download, Share, Smartphone } from 'lucide-react';
import { useInstall, usePush } from '@/components/pwa/usePwa';
import { saveReminders, sendTestNotification } from '@/server/actions/push';
import { hourLabel } from '@/lib/reminders';
import styles from './Settings.module.css';

const HOURS = Array.from({ length: 24 }, (_, h) => h);

/** "Story on your phone": install the app, daily reminders, test notification. */
export default function AppSettings({ reminders: initial }) {
  const { standalone, ios, canPrompt, install } = useInstall();
  const push = usePush();
  const [reminders, setReminders] = useState(initial);
  const [note, setNote] = useState('');

  const update = async (kind, patch) => {
    const next = { ...reminders, [kind]: { ...reminders[kind], ...patch } };
    setReminders(next);
    const result = await saveReminders(next);
    setNote(result.ok ? 'Reminder saved' : result.error);
  };

  const test = async () => {
    setNote('Sending…');
    const result = await sendTestNotification();
    setNote(result.ok ? 'Sent. Check your notifications.' : result.error);
  };

  return (
    <section className={`card ${styles.section}`}>
      <h2>Story on your phone</h2>

      {standalone ? (
        <p className={styles.row}>
          <Smartphone size={18} aria-hidden /> Installed. Story opens from your home screen like an app.
        </p>
      ) : canPrompt ? (
        <button type='button' className='btn btn-soft' onClick={install}>
          <Download size={16} aria-hidden /> Install Story
        </button>
      ) : ios ? (
        <p className={styles.row}>
          <Share size={18} aria-hidden /> In Safari, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.
          Notifications on iPhone work once Story is on your home screen.
        </p>
      ) : (
        <p className={styles.hint}>To install, use your browser menu: “Install app” or “Add to Home screen”.</p>
      )}

      <div className={styles.reminderHead}>
        <div>
          <strong>Daily reminders</strong>
          <span className={styles.hint}>
            {push.status === 'on' && 'On for this device.'}
            {push.status === 'off' && 'A gentle nudge, at most twice a day.'}
            {push.status === 'blocked' && 'Notifications are blocked for Story in this browser’s site settings.'}
            {push.status === 'needs-install' && 'Add Story to your home screen first.'}
            {push.status === 'unsupported' && 'This browser can’t receive notifications.'}
            {push.status === 'loading' && '…'}
          </span>
        </div>
        {push.status === 'on' ? (
          <button type='button' className='btn btn-quiet' onClick={push.disable} disabled={push.busy}>
            <BellOff size={16} aria-hidden /> Turn off
          </button>
        ) : push.status === 'off' ? (
          <button type='button' className='btn' onClick={push.enable} disabled={push.busy}>
            <Bell size={16} aria-hidden /> {push.busy ? 'Turning on…' : 'Turn on'}
          </button>
        ) : null}
      </div>
      {push.error && <p className='error-text'>{push.error}</p>}

      {push.status === 'on' && (
        <>
          {[
            ['morning', 'Morning questions'],
            ['evening', 'Evening check-in'],
          ].map(([kind, label]) => (
            <div key={kind} className={styles.reminder}>
              <label className={styles.toggle}>
                <input type='checkbox' checked={reminders[kind].on} onChange={(e) => update(kind, { on: e.target.checked })} />
                <span>{label}</span>
              </label>
              <select
                className='input'
                aria-label={`${label} time`}
                value={reminders[kind].hour}
                disabled={!reminders[kind].on}
                onChange={(e) => update(kind, { hour: Number(e.target.value) })}
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {hourLabel(h)}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <p className={styles.hint}>The evening check-in is skipped on days you’ve already written.</p>
          <button type='button' className='btn btn-quiet' onClick={test}>
            Send a test notification
          </button>
        </>
      )}
      {note && <p className={styles.hint} role='status'>{note}</p>}
    </section>
  );
}
