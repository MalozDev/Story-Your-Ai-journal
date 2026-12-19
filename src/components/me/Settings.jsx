'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, LogOut } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { GENDERS, THEMES } from '@/lib/themes';
import { saveSettings } from '@/server/actions/settings';
import { logoutUser } from '@/server/actions/auth';
import AppSettings from './AppSettings';
import styles from './Settings.module.css';

const STYLES = [
  ['gentle', 'Gently'],
  ['curious', 'Curiously'],
  ['playful', 'Playfully'],
  ['direct', 'Directly'],
];

export default function Settings({ user, progress, aiOn }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: user.name,
    gender: user.gender,
    theme: user.theme,
    lifeTitle: user.lifeTitle,
    birthYear: user.birthYear ?? '',
    questionStyle: user.questionStyle,
  });
  const [status, setStatus] = useState('idle'); // idle | saving | saved
  const [error, setError] = useState('');

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setStatus('idle');
  };

  const save = async (event) => {
    event.preventDefault();
    setStatus('saving');
    setError('');
    const result = await saveSettings({ ...form, birthYear: form.birthYear ? Number(form.birthYear) : undefined });
    if (!result.ok) {
      setError(result.error);
      setStatus('idle');
      return;
    }
    setStatus('saved');
    router.refresh();
  };

  const joined = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null;

  return (
    <div data-theme={form.theme} className={styles.preview}>
      <PageHeader eyebrow='Me' title={form.name || 'Me'} intro={joined ? `Writing since ${joined}` : undefined} />

      <div className={styles.stats}>
        <div>
          <strong>{progress.total}</strong>
          <span>moments</span>
        </div>
        <div>
          <strong>{progress.streak}</strong>
          <span>day streak</span>
        </div>
        <div>
          <strong>{progress.coverage ? `${progress.coverage.percent}%` : '–'}</strong>
          <span>of life told</span>
        </div>
      </div>

      <form className={styles.form} onSubmit={save}>
        <section className={`card ${styles.section}`}>
          <h2>Journal style</h2>
          <div className={styles.themes}>
            {Object.values(THEMES).map((theme) => (
              <label key={theme.id} className={styles.theme} data-theme={theme.id} data-active={form.theme === theme.id}>
                <input type='radio' name='theme' value={theme.id} checked={form.theme === theme.id} onChange={() => set('theme', theme.id)} />
                <span className={styles.themeSample} aria-hidden>
                  <i />
                  <b>Aa</b>
                </span>
                <strong>{theme.name}</strong>
                <span>{theme.mood}</span>
                {form.theme === theme.id && <Check size={16} className={styles.check} aria-hidden />}
              </label>
            ))}
          </div>
        </section>

        <section className={`card ${styles.section}`}>
          <h2>About you</h2>
          <div className='field'>
            <label htmlFor='name'>Name</label>
            <input id='name' className='input' value={form.name} onChange={(e) => set('name', e.target.value)} required />
          </div>
          <div className='field'>
            <label htmlFor='gender'>Gender</label>
            <select id='gender' className='input' value={form.gender} onChange={(e) => set('gender', e.target.value)}>
              {GENDERS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div className='field'>
            <label htmlFor='lifeTitle'>The title of your life story</label>
            <input id='lifeTitle' className='input' value={form.lifeTitle} onChange={(e) => set('lifeTitle', e.target.value)} maxLength={120} />
          </div>
          <div className='field'>
            <label htmlFor='birthYear'>Birth year</label>
            <input id='birthYear' className='input' type='number' inputMode='numeric' min='1900' max={new Date().getFullYear()} value={form.birthYear} onChange={(e) => set('birthYear', e.target.value)} />
          </div>
        </section>

        <section className={`card ${styles.section}`}>
          <h2>How Story asks</h2>
          <div className={styles.styles}>
            {STYLES.map(([id, label]) => (
              <label key={id} className={styles.chip} data-active={form.questionStyle === id}>
                <input type='radio' name='questionStyle' value={id} checked={form.questionStyle === id} onChange={() => set('questionStyle', id)} />
                {label}
              </label>
            ))}
          </div>
        </section>

        {error && <p className='error-text'>{error}</p>}
        <button type='submit' className='btn btn-block' disabled={status === 'saving'}>
          {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : 'Save changes'}
        </button>
      </form>

      <div className={styles.app}>
        <AppSettings reminders={user.reminders} />
      </div>

      <section className={styles.footer}>
        <p className={styles.engine} data-on={aiOn}>
          AI engine: {aiOn ? 'on' : 'off (questions come from a built-in set until an API key is added)'}
        </p>
        <form action={logoutUser}>
          <button type='submit' className='btn btn-quiet btn-block'>
            <LogOut size={16} aria-hidden /> Sign out
          </button>
        </form>
      </section>
    </div>
  );
}
