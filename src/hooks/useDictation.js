'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Free speech-to-text using the browser's built-in SpeechRecognition
// (Chrome, Edge, Safari). Where it isn't available, `supported` is false and
// the app falls back to recording audio with a typed note.

const getRecognitionClass = () =>
  typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null;

/**
 * onFinal(text) is called with each finished phrase, so callers can append it
 * to their own state from an event handler instead of syncing it in an effect.
 */
export function useDictation({ lang, onFinal } = {}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState('');
  const [interim, setInterim] = useState('');
  const recognitionRef = useRef(null);
  const wantListeningRef = useRef(false);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => {
    // Feature detection has to wait for the browser
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(Boolean(getRecognitionClass()));
    return () => recognitionRef.current?.abort();
  }, []);

  const start = useCallback(() => {
    const Recognition = getRecognitionClass();
    if (!Recognition) return false;

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang || navigator.language || 'en-US';

    recognition.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalChunk += result[0].transcript;
        else interimChunk += result[0].transcript;
      }
      if (finalChunk.trim()) {
        setFinalText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${finalChunk.trim()}`);
        onFinalRef.current?.(finalChunk.trim());
      }
      setInterim(interimChunk);
    };
    // Browsers stop recognition after silence; restart while the user still wants it
    recognition.onend = () => {
      if (wantListeningRef.current) {
        try {
          recognition.start();
          return;
        } catch {
          // fall through and stop
        }
      }
      setListening(false);
      setInterim('');
    };
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        wantListeningRef.current = false;
      }
    };

    recognitionRef.current = recognition;
    wantListeningRef.current = true;
    setFinalText('');
    setInterim('');
    try {
      recognition.start();
      setListening(true);
      return true;
    } catch {
      return false;
    }
  }, [lang]);

  const stop = useCallback(() => {
    wantListeningRef.current = false;
    recognitionRef.current?.stop();
  }, []);

  const reset = useCallback(() => {
    setFinalText('');
    setInterim('');
  }, []);

  return { supported, listening, transcript: finalText, interim, start, stop, reset };
}
