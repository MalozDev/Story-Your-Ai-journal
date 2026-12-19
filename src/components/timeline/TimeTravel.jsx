'use client';

import { useState } from 'react';
import Conversation from '@/components/entry/Conversation';
import styles from './TimeTravel.module.css';

const AGES = [6, 10, 14, 18, 25];

/** Choose a destination, then a guided memory interview about it. */
export default function TimeTravel({ birthYear, initialFocus }) {
  const [focus, setFocus] = useState(initialFocus || '');
  const [draft, setDraft] = useState('');

  if (focus) {
    return (
      <div className={styles.travel}>
        <p className={styles.destination}>
          Travelling to <strong>{focus}</strong>{' '}
          <button type='button' onClick={() => setFocus('')}>
            change
          </button>
        </p>
        <Conversation key={focus} mode='timetravel' focus={focus} saveLabel='Bring this memory home' doneHref='/timeline' />
      </div>
    );
  }

  const suggestions = birthYear
    ? AGES.filter((age) => birthYear + age <= new Date().getFullYear()).map((age) => ({
        label: `Age ${age}`,
        focus: `${birthYear + age}, when I was ${age}`,
      }))
    : [
        { label: 'My childhood home', focus: 'my childhood home' },
        { label: 'First day of school', focus: 'my first day of school' },
        { label: 'My teenage years', focus: 'my teenage years' },
      ];

  return (
    <div className={styles.travel}>
      <div className={styles.suggestions}>
        {suggestions.map((s) => (
          <button key={s.label} type='button' className={styles.suggestion} onClick={() => setFocus(s.focus)}>
            {s.label}
          </button>
        ))}
      </div>
      <form
        className={styles.custom}
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) setFocus(draft.trim());
        }}
      >
        <input className='input' value={draft} onChange={(e) => setDraft(e.target.value)} placeholder='Or anywhere: “1999”, “Grandma’s house”, “my first job”' maxLength={120} aria-label='Where to travel' />
        <button type='submit' className='btn' disabled={!draft.trim()}>
          Go
        </button>
      </form>
    </div>
  );
}
