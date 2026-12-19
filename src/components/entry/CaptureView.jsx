'use client';

import { useState } from 'react';
import MomentComposer from './MomentComposer';

/** The capture screen: one composer, then follow-ups, then "add another". */
export default function CaptureView({ defaultYear }) {
  const [round, setRound] = useState(0);
  const [prompt, setPrompt] = useState(undefined);

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <MomentComposer
        key={`${round}-${prompt ?? ''}`}
        kind='moment'
        prompt={prompt}
        allowWhen
        defaultYear={prompt ? undefined : defaultYear}
        autoFocus
        placeholder='What happened? Who was there? How did it feel?'
        onFollowUp={(text) => {
          setPrompt(text);
          setRound((r) => r + 1);
        }}
      />
      <button
        type='button'
        className='btn btn-quiet'
        onClick={() => {
          setPrompt(undefined);
          setRound((r) => r + 1);
        }}
      >
        Start a new moment
      </button>
    </div>
  );
}
