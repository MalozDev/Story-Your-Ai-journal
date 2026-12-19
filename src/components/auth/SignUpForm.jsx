'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { GENDERS, THEMES } from '@/lib/themes';
import { registerUser } from '@/server/actions/auth';
import styles from './Auth.module.css';

/** One screen: name, gender (suggests a journal template), email, password. */
export default function SignUpForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', gender: '', email: '', password: '' });
  const [error, setError] = useState({ message: '', field: null });
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const previewTheme = GENDERS.find((g) => g.id === form.gender)?.theme;

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError({ message: '', field: null });

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const result = await registerUser({ ...form, timezone });
    if (!result.ok) {
      setError({ message: result.error, field: result.field ?? null });
      setSubmitting(false);
      return;
    }

    const signedIn = await signIn('credentials', { email: form.email, password: form.password, redirect: false });
    router.push(signedIn?.error ? '/login' : '/onboarding');
    router.refresh();
  };

  return (
    <div className={styles.page} data-theme={previewTheme}>
      <form className={`card ${styles.card}`} onSubmit={submit} noValidate>
        <Link href='/' className={styles.logo}>
          Story
        </Link>
        <div className={styles.heading}>
          <h1>Start your story</h1>
          <p>Everything else, Story will ask you along the way.</p>
        </div>

        <div className='field'>
          <label htmlFor='name'>Your name</label>
          <input id='name' className='input' autoComplete='given-name' required value={form.name} onChange={set('name')} aria-invalid={error.field === 'name'} />
        </div>

        <fieldset className={styles.genders} aria-invalid={error.field === 'gender'}>
          <legend>I am</legend>
          <div className={styles.genderOptions}>
            {GENDERS.map((g) => {
              const theme = THEMES[g.theme];
              return (
                <label key={g.id} className={styles.gender} data-theme={g.theme} data-active={form.gender === g.id}>
                  <input type='radio' name='gender' value={g.id} checked={form.gender === g.id} onChange={set('gender')} />
                  <span className={styles.swatches} aria-hidden>
                    {theme.swatches.map((c) => (
                      <i key={c} style={{ background: c }} />
                    ))}
                  </span>
                  <span className={styles.genderLabel}>{g.label}</span>
                  <span className={styles.genderTheme}>{theme.name} journal</span>
                </label>
              );
            })}
          </div>
          <p className={styles.hint}>
            {previewTheme ? `${THEMES[previewTheme].mood}. ` : ''}This picks a journal style for you, and you can change it any
            time.
          </p>
        </fieldset>

        <div className='field'>
          <label htmlFor='email'>Email</label>
          <input id='email' className='input' type='email' autoComplete='email' required value={form.email} onChange={set('email')} aria-invalid={error.field === 'email'} />
        </div>
        <div className='field'>
          <label htmlFor='password'>Password</label>
          <input id='password' className='input' type='password' autoComplete='new-password' minLength={8} required value={form.password} onChange={set('password')} aria-invalid={error.field === 'password'} placeholder='At least 8 characters' />
        </div>

        {error.message && <p className='error-text' role='alert'>{error.message}</p>}

        <button type='submit' className='btn btn-block' disabled={submitting}>
          {submitting ? 'Creating your journal…' : 'Create my journal'}
        </button>

        <p className={styles.switch}>
          Already writing? <Link href='/login'>Sign in</Link>
        </p>
      </form>
    </div>
  );
}
