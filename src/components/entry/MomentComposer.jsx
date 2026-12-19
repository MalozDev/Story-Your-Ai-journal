'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Sparkles } from 'lucide-react';
import AudioRecorder from '@/components/ui/AudioRecorder';
import PhotoPicker from '@/components/ui/PhotoPicker';
import { getMoment, saveMoment } from '@/server/actions/moments';
import styles from './MomentComposer.module.css';

const THIS_YEAR = new Date().getFullYear();

/**
 * Write, speak or attach photos to save one moment.
 *
 * kind: 'moment' | 'daily' | 'dream'
 * prompt / questionId: the question being answered, if any
 * allowWhen: let the user say when it happened (today, a date or a year)
 */
export default function MomentComposer({
  kind = 'moment',
  prompt,
  showPrompt = true,
  questionId,
  allowWhen = false,
  defaultYear,
  placeholder = 'Start writing…',
  submitLabel = 'Save to my story',
  autoFocus = false,
  onSaved,
  onFollowUp,
}) {
  const [text, setText] = useState('');
  const [audio, setAudio] = useState(null);
  const [audioBusy, setAudioBusy] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [photosBusy, setPhotosBusy] = useState(false);
  const [when, setWhen] = useState(defaultYear ? 'year' : 'today');
  const [date, setDate] = useState('');
  const [year, setYear] = useState(defaultYear ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null);

  const handleAudio = ({ audio: nextAudio, transcript, uploading }) => {
    setAudio(nextAudio);
    setAudioBusy(uploading);
    // Free browser transcription lands in the text, where it can be corrected
    if (transcript && !uploading) {
      setText((current) => (current.trim() ? `${current.trim()}\n\n${transcript}` : transcript));
    }
  };

  const noTranscript = audio && !audio.transcribed;
  const busy = saving || audioBusy || photosBusy;
  const empty = !text.trim() && !audio && photos.length === 0;

  const submit = async (event) => {
    event.preventDefault();
    if (busy || empty) return;
    setSaving(true);
    setError('');
    const result = await saveMoment({
      kind,
      text,
      prompt,
      questionId,
      when: allowWhen ? when : 'today',
      date: when === 'date' ? date : undefined,
      year: when === 'year' && year ? Number(year) : undefined,
      photos,
      audio,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSaved(result.moment);
    onSaved?.(result.moment);
  };

  if (saved) return <SavedNotice moment={saved} onFollowUp={onFollowUp} />;

  return (
    <form className={styles.composer} onSubmit={submit}>
      {prompt && showPrompt && <p className={styles.prompt}>{prompt}</p>}

      <textarea
        className='input'
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={noTranscript ? 'Add a short note about your recording…' : placeholder}
        aria-label={prompt || 'Your entry'}
        autoFocus={autoFocus}
      />

      <div className={styles.tools}>
        <AudioRecorder onChange={handleAudio} disabled={saving} />
        <PhotoPicker photos={photos} onChange={setPhotos} onBusyChange={setPhotosBusy} />
      </div>

      {allowWhen && (
        <fieldset className={styles.when}>
          <legend className='eyebrow'>When did this happen?</legend>
          <div className={styles.whenOptions}>
            {[
              ['today', 'Today'],
              ['date', 'On a day'],
              ['year', 'In a year'],
            ].map(([value, label]) => (
              <label key={value} className={styles.chip} data-active={when === value}>
                <input type='radio' name='when' value={value} checked={when === value} onChange={() => setWhen(value)} />
                {label}
              </label>
            ))}
            {when === 'date' && (
              <input className='input' type='date' value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} aria-label='Date' />
            )}
            {when === 'year' && (
              <input className='input' type='number' inputMode='numeric' min='1900' max={THIS_YEAR} placeholder='e.g. 2009' value={year} onChange={(e) => setYear(e.target.value)} aria-label='Year' />
            )}
          </div>
        </fieldset>
      )}

      {error && <p className='error-text'>{error}</p>}

      <button type='submit' className='btn' disabled={busy || empty}>
        {saving ? 'Saving…' : audioBusy || photosBusy ? 'Uploading…' : submitLabel}
      </button>
    </form>
  );
}

/** After saving: reassurance, then the engine's follow-up questions when ready. */
function SavedNotice({ moment, onFollowUp }) {
  const [current, setCurrent] = useState(moment);

  useEffect(() => {
    if (current.processed) return undefined;
    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      const next = await getMoment(moment.id).catch(() => null);
      if (next) setCurrent(next);
      if (next?.processed || tries >= 15) clearInterval(timer);
    }, 2500);
    return () => clearInterval(timer);
  }, [moment.id, current.processed]);

  return (
    <motion.div className={styles.saved} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <p className={styles.savedTitle}>
        <Check size={18} aria-hidden /> Saved to your story
      </p>
      {current.kind !== 'dream' && (
        <p className={styles.savedNote}>
          {current.processed
            ? current.title
              ? `Filed as “${current.title}”.`
              : 'Filed into your story.'
            : 'Story is finding where this belongs in your life…'}
        </p>
      )}
      <AnimatePresence>
        {current.followUps?.length > 0 && onFollowUp && (
          <motion.div className={styles.followUps} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className='eyebrow'>
              <Sparkles size={12} aria-hidden /> Want to add more?
            </p>
            {current.followUps.map((q) => (
              <button key={q} type='button' className={styles.followUp} onClick={() => onFollowUp(q)}>
                {q}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
