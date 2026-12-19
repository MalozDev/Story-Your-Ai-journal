'use client';

import { useState } from 'react';
import { MoonStar } from 'lucide-react';
import MomentComposer from './MomentComposer';
import MomentList from './MomentList';
import styles from './DreamsView.module.css';

export default function DreamsView({ dreams, symbols }) {
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState([]);

  return (
    <div className={styles.dreams}>
      <div className={`card ${styles.composer}`}>
        <MomentComposer
          key={round}
          kind='dream'
          placeholder='Where were you? Who was there? What happened, even in pieces?'
          submitLabel='Keep this dream'
          onSaved={(m) => setSaved((s) => [m, ...s])}
        />
        {saved.length > 0 && (
          <button type='button' className='btn btn-quiet' onClick={() => setRound((r) => r + 1)}>
            Log another dream
          </button>
        )}
      </div>

      {symbols.length > 0 && (
        <section className={styles.patterns} aria-label='Recurring symbols'>
          <h2>
            <MoonStar size={18} aria-hidden /> What keeps returning
          </h2>
          <ul>
            {symbols.map((s) => (
              <li key={s.symbol}>
                {s.symbol} <span>×{s.count}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <MomentList
        key={saved.length}
        moments={[...saved, ...dreams]}
        empty='No dreams yet. Keep Story by your bed and write the next one down as soon as you wake.'
      />
    </div>
  );
}
