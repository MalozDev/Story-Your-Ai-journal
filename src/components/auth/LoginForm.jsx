'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { syncThemeCookie } from '@/server/actions/auth';
import styles from './Auth.module.css';

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    const result = await signIn('credentials', { email, password, redirect: false });
    if (result?.error) {
      setError('That email and password don’t match.');
      setSubmitting(false);
      return;
    }

    await syncThemeCookie();
    router.push('/today');
    router.refresh();
  };

  return (
    <div className={styles.page}>
      <form className={`card ${styles.card}`} onSubmit={submit}>
        <Link href='/' className={styles.logo}>
          Story
        </Link>
        <div className={styles.heading}>
          <h1>Welcome back</h1>
          <p>Your story missed you.</p>
        </div>

        <div className='field'>
          <label htmlFor='email'>Email</label>
          <input id='email' className='input' type='email' autoComplete='email' required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className='field'>
          <label htmlFor='password'>Password</label>
          <input id='password' className='input' type='password' autoComplete='current-password' required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>

        {error && <p className='error-text' role='alert'>{error}</p>}

        <button type='submit' className='btn btn-block' disabled={submitting}>
          {submitting ? 'Opening your journal…' : 'Sign in'}
        </button>

        <p className={styles.switch}>
          New here? <Link href='/signup'>Start your story</Link>
        </p>
      </form>
    </div>
  );
}
