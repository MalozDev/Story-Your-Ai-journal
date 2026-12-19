'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Flame, History, MoonStar, RefreshCw, Sunset } from 'lucide-react';
import MomentComposer from '@/components/entry/MomentComposer';
import { swapQuestion } from '@/server/actions/moments';
import ReminderNudge from './ReminderNudge';
import styles from './TodayView.module.css';

const KIND_LABEL = { today: 'About today', gap: 'From your past', thread: 'Following a thread' };

export default function TodayView({ name, dateLabel, greeting, evening, morning, questions: initial, progress }) {
  const [questions, setQuestions] = useState(initial);
  const [open, setOpen] = useState(null); // question id, or a follow-up text
  const [swapping, setSwapping] = useState(null);
  const answered = questions.filter((q) => q.momentId).length;

  const swap = async (id) => {
    setSwapping(id);
    const result = await swapQuestion(id);
    if (result.ok) setQuestions((qs) => qs.map((q) => (q.id === id ? result.question : q)));
    setSwapping(null);
  };

  const shortcuts = [
    { href: '/report', icon: Sunset, title: 'Report my day', text: 'A two-minute evening chat', highlight: evening },
    { href: '/dreams', icon: MoonStar, title: 'Log a dream', text: 'Before it fades', highlight: morning },
    { href: '/time-travel', icon: History, title: 'Travel back', text: 'Visit a year of your life' },
  ];

  return (
    <div className={styles.today}>
      <header className={styles.header}>
        <p className='eyebrow'>{dateLabel}</p>
        <h1>
          {greeting}, {name}.
        </h1>
        <p className={styles.sub}>
          {answered === questions.length && questions.length
            ? 'Today’s page is written. Thank you.'
            : 'Here is today’s page. Answer one, or all three.'}
        </p>
      </header>

      <div className={styles.stats}>
        <span>
          <Flame size={16} aria-hidden /> {progress.streak} day{progress.streak === 1 ? '' : 's'} in a row
        </span>
        <span>{progress.total} moments saved</span>
        {progress.coverage && (
          <span className={styles.coverage} title={`${progress.coverage.covered} of ${progress.coverage.years} years have memories`}>
            <i style={{ width: `${Math.max(progress.coverage.percent, 3)}%` }} />
            <em>{progress.coverage.percent}% of your life told</em>
          </span>
        )}
      </div>

      <ReminderNudge />

      <section className={styles.questions} aria-label='Today’s questions'>
        {questions.map((q, i) => (
          <motion.article
            key={q.id}
            className={`card ${styles.question}`}
            data-answered={Boolean(q.momentId)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <p className='eyebrow'>{KIND_LABEL[q.kind] ?? 'Question'}</p>
            <h2 className={styles.questionText}>{q.text}</h2>

            {q.momentId ? (
              <p className={styles.done}>
                <Check size={16} aria-hidden /> Answered
              </p>
            ) : open === q.id ? (
              <MomentComposer
                kind='daily'
                prompt={q.text}
                showPrompt={false}
                questionId={q.id}
                autoFocus
                placeholder='Write, or tap “Tell it out loud”…'
                onSaved={(moment) => setQuestions((qs) => qs.map((x) => (x.id === q.id ? { ...x, momentId: moment.id } : x)))}
                onFollowUp={(text) => setOpen(text)}
              />
            ) : (
              <div className={styles.questionActions}>
                <button type='button' className='btn' onClick={() => setOpen(q.id)}>
                  Answer
                </button>
                <button type='button' className='btn btn-quiet' onClick={() => swap(q.id)} disabled={swapping === q.id}>
                  <RefreshCw size={15} aria-hidden className={swapping === q.id ? styles.spin : undefined} />
                  Ask me something else
                </button>
              </div>
            )}
          </motion.article>
        ))}

        <AnimatePresence>
          {open && !questions.some((q) => q.id === open) && (
            <motion.article key={open} className={`card ${styles.question}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p className='eyebrow'>Going deeper</p>
              <MomentComposer kind='daily' prompt={open} autoFocus onFollowUp={(text) => setOpen(text)} />
            </motion.article>
          )}
        </AnimatePresence>
      </section>

      <section className={styles.shortcuts} aria-label='More ways to write'>
        {shortcuts.map(({ href, icon: Icon, title, text, highlight }) => (
          <Link key={href} href={href} className={styles.shortcut} data-highlight={Boolean(highlight)}>
            <Icon size={22} aria-hidden />
            <strong>{title}</strong>
            <span>{text}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
