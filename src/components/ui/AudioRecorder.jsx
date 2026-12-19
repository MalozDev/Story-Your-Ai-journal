'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2 } from 'lucide-react';
import { useDictation } from '@/hooks/useDictation';
import { uploadToCloudinary } from '@/lib/upload';
import styles from './AudioRecorder.module.css';

const pickMimeType = () => {
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  return options.find((type) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) || '';
};

const formatTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/**
 * Record your voice. While recording, the browser transcribes for free where it
 * can; the audio itself is uploaded to Cloudinary and attached to the entry.
 *
 * onChange({ audio, transcript, uploading }) is called whenever the result changes.
 */
export default function AudioRecorder({ onChange, disabled }) {
  const transcriptRef = useRef('');
  const dictation = useDictation({
    onFinal: (phrase) => {
      transcriptRef.current = `${transcriptRef.current} ${phrase}`.trim();
    },
  });
  const [state, setState] = useState('idle'); // idle | recording | uploading | done | error
  const [seconds, setSeconds] = useState(0);
  const [localUrl, setLocalUrl] = useState(null);
  const [error, setError] = useState('');
  const recorderRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      clearInterval(timerRef.current);
      recorderRef.current?.stream?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  const start = async () => {
    setError('');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError('Story needs permission to use your microphone.');
      return;
    }

    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks = [];
    const startedAt = Date.now();

    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(timerRef.current);
      dictation.stop();

      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      const duration = Math.round((Date.now() - startedAt) / 1000);
      setLocalUrl(URL.createObjectURL(blob));
      setState('uploading');
      onChange?.({ audio: null, transcript: transcriptRef.current, uploading: true });

      try {
        const extension = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
        const file = new File([blob], `voice-note.${extension}`, { type: blob.type });
        const uploaded = await uploadToCloudinary(file);
        // Give the recognizer a moment to deliver its last words
        await new Promise((r) => setTimeout(r, 400));
        const transcript = transcriptRef.current.trim();
        setState('done');
        onChange?.({
          audio: { publicId: uploaded.publicId, url: uploaded.url, duration, transcribed: Boolean(transcript) },
          transcript,
          uploading: false,
        });
      } catch (e) {
        setState('error');
        setError(e.message || 'Could not save the recording.');
        onChange?.({ audio: null, transcript: transcriptRef.current, uploading: false });
      }
    };

    recorderRef.current = recorder;
    transcriptRef.current = '';
    recorder.start();
    if (dictation.supported) dictation.start();
    setSeconds(0);
    timerRef.current = setInterval(() => setSeconds(Math.round((Date.now() - startedAt) / 1000)), 500);
    setState('recording');
  };

  const stop = () => recorderRef.current?.state === 'recording' && recorderRef.current.stop();

  const discard = () => {
    setLocalUrl(null);
    setState('idle');
    dictation.reset();
    transcriptRef.current = '';
    onChange?.({ audio: null, transcript: '', uploading: false });
  };

  return (
    <div className={styles.recorder} data-state={state}>
      {state === 'idle' || state === 'error' ? (
        <button type='button' className={styles.record} onClick={start} disabled={disabled}>
          <Mic size={18} aria-hidden /> Tell it out loud
        </button>
      ) : null}

      {state === 'recording' && (
        <div className={styles.live}>
          <span className={styles.pulse} aria-hidden />
          <span className={styles.time}>{formatTime(seconds)}</span>
          <p className={styles.transcript} aria-live='polite'>
            {dictation.supported
              ? `${dictation.transcript} ${dictation.interim}`.trim() || 'Listening…'
              : 'Recording… (this browser can’t transcribe, so add a short note below)'}
          </p>
          <button type='button' className={styles.stop} onClick={stop} aria-label='Stop recording'>
            <Square size={16} aria-hidden /> Done
          </button>
        </div>
      )}

      {(state === 'uploading' || state === 'done') && localUrl && (
        <div className={styles.result}>
          { }
          <audio controls src={localUrl} className={styles.player} />
          <span className={styles.status}>{state === 'uploading' ? 'Saving voice note…' : 'Voice note attached'}</span>
          <button type='button' className={styles.discard} onClick={discard} aria-label='Remove voice note'>
            <Trash2 size={16} aria-hidden />
          </button>
        </div>
      )}

      {error && <p className='error-text'>{error}</p>}
    </div>
  );
}
