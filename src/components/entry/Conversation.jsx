'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mic, MicOff, Send } from 'lucide-react';
import { useDictation } from '@/hooks/useDictation';
import { finishConversation } from '@/server/actions/conversations';
import styles from './Conversation.module.css';

const START = 'Begin.';

async function streamInto(response, onText) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    onText(text);
  }
  return text;
}

/**
 * A guided interview with Story ("Report my day" or "Time travel").
 * You answer by typing or by speaking; at the end it becomes one journal entry.
 */
export default function Conversation({ mode, focus, saveLabel = 'Save to my story', doneHref = '/today' }) {
  const router = useRouter();
  const [messages, setMessages] = useState([{ role: 'user', content: START }]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // Spoken words flow into the answer box
  const dictation = useDictation({
    onFinal: (phrase) => setDraft((d) => `${d}${d && !d.endsWith(' ') ? ' ' : ''}${phrase}`),
  });
  const endRef = useRef(null);
  const startedRef = useRef(false);

  const ask = async (history) => {
    setThinking(true);
    setError('');
    setMessages([...history, { role: 'assistant', content: '' }]);
    try {
      const response = await fetch('/api/engine/converse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, focus, messages: history }),
      });
      if (!response.ok) throw new Error();
      const reply = await streamInto(response, (text) =>
        setMessages([...history, { role: 'assistant', content: text }]),
      );
      setMessages([...history, { role: 'assistant', content: reply.trim() || '…' }]);
    } catch {
      setMessages(history);
      setError('Story could not reply. Check your connection and try again.');
    } finally {
      setThinking(false);
    }
  };

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    ask([{ role: 'user', content: START }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);


  const send = (event) => {
    event?.preventDefault();
    const content = draft.trim();
    if (!content || thinking) return;
    if (dictation.listening) dictation.stop();
    dictation.reset();
    setDraft('');
    ask([...messages, { role: 'user', content }]);
  };

  const answered = messages.filter((m, i) => m.role === 'user' && i > 0).length;

  const save = async () => {
    setSaving(true);
    setError('');
    const result = await finishConversation({ mode, focus, messages: messages.filter((m) => m.content) });
    if (!result.ok) {
      setError(result.error);
      setSaving(false);
      return;
    }
    router.push(doneHref);
    router.refresh();
  };

  return (
    <div className={styles.conversation}>
      <ol className={styles.thread}>
        {messages.slice(1).map((m, i) => (
          <motion.li
            key={i}
            className={styles.bubble}
            data-role={m.role}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {m.content || <span className={styles.dots} aria-label='Story is thinking' />}
          </motion.li>
        ))}
        <li ref={endRef} aria-hidden />
      </ol>

      {error && <p className='error-text'>{error}</p>}

      <form className={styles.composer} onSubmit={send}>
        <textarea
          className='input'
          rows={2}
          value={dictation.listening ? `${draft}${dictation.interim ? ` ${dictation.interim}` : ''}` : draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) send(e);
          }}
          placeholder={dictation.listening ? 'Listening…' : 'Type or tap the mic to speak'}
          aria-label='Your answer'
          disabled={saving}
        />
        <div className={styles.actions}>
          {dictation.supported && (
            <button
              type='button'
              className={styles.icon}
              data-active={dictation.listening}
              onClick={() => (dictation.listening ? dictation.stop() : dictation.start())}
              aria-label={dictation.listening ? 'Stop dictation' : 'Speak your answer'}
            >
              {dictation.listening ? <MicOff size={18} aria-hidden /> : <Mic size={18} aria-hidden />}
            </button>
          )}
          <button type='submit' className={styles.icon} disabled={!draft.trim() || thinking} aria-label='Send'>
            <Send size={18} aria-hidden />
          </button>
        </div>
      </form>

      <button type='button' className='btn btn-block' onClick={save} disabled={!answered || thinking || saving}>
        {saving ? 'Writing your entry…' : saveLabel}
      </button>
    </div>
  );
}
