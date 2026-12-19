'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { completeOnboarding } from '@/server/actions/settings';
import styles from './Onboarding.module.css';

const STYLES = [
  { id: 'gentle', label: 'Gently', hint: 'Soft questions, no pressure' },
  { id: 'curious', label: 'Curiously', hint: 'Ask me for the details' },
  { id: 'playful', label: 'Playfully', hint: 'Keep it light' },
  { id: 'direct', label: 'Directly', hint: 'Short and to the point' },
];

/** Three quick questions, asked the way Story will talk from now on. */
export default function Onboarding({ name }) {
  const [step, setStep] = useState(0);
  const [lifeTitle, setLifeTitle] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [questionStyle, setQuestionStyle] = useState('gentle');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const finish = async () => {
    setSaving(true);
    setError('');
    const result = await completeOnboarding({
      lifeTitle,
      birthYear: birthYear ? Number(birthYear) : undefined,
      questionStyle,
    });
    // On success the action redirects to /today
    if (result && !result.ok) {
      setError(result.error);
      setSaving(false);
    }
  };

  const steps = [
    {
      say: `Hello ${name}. I’m Story. I’ll ask you a few questions each day, and over time I’ll help you write the story of your whole life.`,
      ask: 'If your life were a book, what would its title be?',
      body: (
        <input className='input' value={lifeTitle} onChange={(e) => setLifeTitle(e.target.value)} placeholder='e.g. “The Long Way Home”' maxLength={120} autoFocus aria-label='Your life’s title' />
      ),
      next: lifeTitle.trim() ? 'That’s beautiful. Next' : 'I’ll think of one later',
    },
    {
      say: 'To place your memories in the right years, I need to know where your story begins.',
      ask: 'What year were you born?',
      body: (
        <input className='input' type='number' inputMode='numeric' min='1900' max={new Date().getFullYear()} value={birthYear} onChange={(e) => setBirthYear(e.target.value)} placeholder='e.g. 1994' aria-label='Birth year' autoFocus />
      ),
      next: birthYear ? 'Next' : 'Skip for now',
    },
    {
      say: 'Last one. Everyone opens up differently.',
      ask: 'How would you like me to ask my questions?',
      body: (
        <div className={styles.styles}>
          {STYLES.map((s) => (
            <label key={s.id} className={styles.option} data-active={questionStyle === s.id}>
              <input type='radio' name='style' value={s.id} checked={questionStyle === s.id} onChange={() => setQuestionStyle(s.id)} />
              <strong>{s.label}</strong>
              <span>{s.hint}</span>
            </label>
          ))}
        </div>
      ),
      next: saving ? 'Opening your journal…' : 'Begin my story',
    },
  ];

  const current = steps[step];
  const last = step === steps.length - 1;

  return (
    <div className={styles.onboarding}>
      <div className={styles.progress} aria-hidden>
        {steps.map((_, i) => (
          <span key={i} data-done={i <= step} />
        ))}
      </div>

      <AnimatePresence mode='wait'>
        <motion.form
          key={step}
          className={styles.step}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.3 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (last) finish();
            else setStep(step + 1);
          }}
        >
          <p className={styles.say}>{current.say}</p>
          <h1 className={styles.ask}>{current.ask}</h1>
          {current.body}
          {error && <p className='error-text'>{error}</p>}
          <div className={styles.actions}>
            {step > 0 && (
              <button type='button' className='btn btn-quiet' onClick={() => setStep(step - 1)} disabled={saving}>
                Back
              </button>
            )}
            <button type='submit' className='btn' disabled={saving}>
              {current.next}
            </button>
          </div>
        </motion.form>
      </AnimatePresence>
    </div>
  );
}
