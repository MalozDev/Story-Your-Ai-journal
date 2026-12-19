'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';
import styles from '@/components/entry/Conversation.module.css';

const EXAMPLES = ['When did I first mention my best friend?', 'What was I worried about last month?', 'What made me happiest this year?'];

/** Chat with your own journal. */
export default function AskStory() {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState('');

  const ask = async (question) => {
    const q = question.trim();
    if (!q || thinking) return;
    const history = messages.filter((m) => m.content);
    setDraft('');
    setError('');
    setThinking(true);
    setMessages([...history, { role: 'user', content: q }, { role: 'assistant', content: '' }]);

    try {
      const response = await fetch('/api/engine/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, history: history.slice(-10) }),
      });
      if (!response.ok) throw new Error();
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setMessages([...history, { role: 'user', content: q }, { role: 'assistant', content: text }]);
      }
    } catch {
      setMessages([...history, { role: 'user', content: q }]);
      setError('Story could not answer right now. Please try again.');
    } finally {
      setThinking(false);
    }
  };

  return (
    <div className={styles.conversation}>
      {!messages.length && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {EXAMPLES.map((e) => (
            <button key={e} type='button' className='btn btn-quiet' onClick={() => ask(e)}>
              {e}
            </button>
          ))}
        </div>
      )}

      <ol className={styles.thread}>
        {messages.map((m, i) => (
          <li key={i} className={styles.bubble} data-role={m.role}>
            {m.content || <span className={styles.dots} aria-label='Story is thinking' />}
          </li>
        ))}
      </ol>

      {error && <p className='error-text'>{error}</p>}

      <form
        className={styles.composer}
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
      >
        <textarea
          className='input'
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              ask(draft);
            }
          }}
          placeholder='Ask about your past…'
          aria-label='Your question'
        />
        <div className={styles.actions}>
          <button type='submit' className={styles.icon} disabled={!draft.trim() || thinking} aria-label='Ask'>
            <Send size={18} aria-hidden />
          </button>
        </div>
      </form>
    </div>
  );
}
