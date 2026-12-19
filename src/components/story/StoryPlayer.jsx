'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import styles from './StoryPlayer.module.css';

// Reading time per slide: ~4.5 words per second, never under 5 seconds.
const durationFor = (slide) =>
  slide.type === 'text' ? Math.max(5000, (slide.text.split(/\s+/).length / 4.5) * 1000) : 4000;

/** Full-screen playback of the life story, with optional spoken narration (free, in-browser). */
export default function StoryPlayer({ slides }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [narrate, setNarrate] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const timerRef = useRef(null);
  const slide = slides[index];
  const last = index === slides.length - 1;

  const go = useCallback((next) => setIndex((i) => Math.min(Math.max(i + next, 0), slides.length - 1)), [slides.length]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection after mount
    setCanSpeak('speechSynthesis' in window);
  }, []);

  // Advance by timer, or after narration of the slide finishes
  useEffect(() => {
    clearTimeout(timerRef.current);
    if (canSpeak) window.speechSynthesis.cancel();
    if (!playing || last) return undefined;

    if (narrate && canSpeak) {
      const text = slide.type === 'text' ? slide.text : [slide.title, slide.subtitle ?? slide.years].filter(Boolean).join('. ');
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.onend = () => {
        timerRef.current = setTimeout(() => go(1), 600);
      };
      window.speechSynthesis.speak(utterance);
    } else {
      timerRef.current = setTimeout(() => go(1), durationFor(slide));
    }
    return () => {
      clearTimeout(timerRef.current);
      if (canSpeak) window.speechSynthesis.cancel();
    };
  }, [index, playing, narrate, canSpeak, slide, last, go]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
      if (e.key === 'Escape') router.push('/story');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, router]);

  return (
    <div className={styles.player} role='region' aria-label='Story player'>
      <AnimatePresence mode='wait'>
        <motion.div
          key={index}
          className={styles.slide}
          data-type={slide.type}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
        >
          {slide.photo && (
            <motion.div
              className={styles.photo}
              style={{ backgroundImage: `url(${slide.photo})` }}
              initial={{ scale: 1.08 }}
              animate={{ scale: 1 }}
              transition={{ duration: durationFor(slide) / 1000, ease: 'linear' }}
              aria-hidden
            />
          )}
          <div className={styles.content}>
            {slide.type === 'cover' || slide.type === 'end' ? (
              <>
                <h1>{slide.title}</h1>
                {slide.subtitle && <p>{slide.subtitle}</p>}
              </>
            ) : slide.type === 'chapter' ? (
              <>
                <span className={styles.chapterNo}>Chapter {slide.number}</span>
                <h2>{slide.title}</h2>
                {slide.years && <p>{slide.years}</p>}
              </>
            ) : (
              <p className={styles.text}>{slide.text}</p>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className={styles.progress} aria-hidden>
        <i style={{ width: `${((index + 1) / slides.length) * 100}%` }} />
      </div>

      <div className={styles.controls}>
        <button type='button' onClick={() => router.push('/story')} aria-label='Close player'>
          <X size={20} aria-hidden />
        </button>
        <button type='button' onClick={() => go(-1)} disabled={index === 0} aria-label='Previous'>
          <ChevronLeft size={22} aria-hidden />
        </button>
        <button type='button' className={styles.play} onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause size={22} aria-hidden /> : <Play size={22} aria-hidden />}
        </button>
        <button type='button' onClick={() => go(1)} disabled={last} aria-label='Next'>
          <ChevronRight size={22} aria-hidden />
        </button>
        {canSpeak && (
          <button type='button' onClick={() => setNarrate((n) => !n)} aria-label={narrate ? 'Stop narration' : 'Read aloud'} data-active={narrate}>
            {narrate ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
          </button>
        )}
      </div>
    </div>
  );
}
