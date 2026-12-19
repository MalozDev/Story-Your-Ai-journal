import Link from 'next/link';
import { BookOpen, CalendarHeart, History, Mic, MoonStar, PlayCircle } from 'lucide-react';
import { mediaUrl } from '@/lib/media';
import styles from './Landing.module.css';

const FEATURES = [
  { icon: CalendarHeart, title: 'A few good questions a day', text: 'About today, about the years you haven’t told yet, and about what you mentioned last week.' },
  { icon: Mic, title: 'Just say it', text: 'Talk instead of typing. Story keeps your voice note and writes down what you said.' },
  { icon: History, title: 'Travel back in time', text: 'Pick a year or an age and Story gently interviews you until the memories come back.' },
  { icon: MoonStar, title: 'Keep your dreams', text: 'Catch them before they fade, and notice the symbols that keep returning.' },
  { icon: BookOpen, title: 'Chapters write themselves', text: 'Your entries become the chapters of your life, in your own voice. You can edit or lock any of them.' },
  { icon: PlayCircle, title: 'Play your story', text: 'Sit back and watch your life unfold, chapter by chapter, with your photos.' },
];

export default function Landing() {
  return (
    <div className={styles.page}>
      <header className={styles.nav}>
        <span className={styles.logo}>Story</span>
        <Link href='/login' className={styles.signIn}>
          Sign in
        </Link>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className='eyebrow'>Your life, written as you live it</p>
          <h1>Every day a page. Over time, your whole story.</h1>
          <p className={styles.lede}>
            Story asks you a few questions each day, listens, and slowly writes the book of your life, in your own
            words.
          </p>
          <div className={styles.cta}>
            <Link href='/signup' className='btn'>
              Start your story
            </Link>
            <span className={styles.ctaNote}>Free · takes 30 seconds</span>
          </div>
        </div>
        <figure className={styles.heroImage}>
          {/* eslint-disable-next-line @next/next/no-img-element -- served by Cloudinary */}
          <img src={mediaUrl('images/three.jpg')} alt='' />
          <figcaption className={`card ${styles.quote}`}>
            <span className='eyebrow'>Today’s question</span>
            <p>“What did the kitchen in your childhood home smell like?”</p>
          </figcaption>
        </figure>
      </section>

      <section className={styles.features} aria-label='What Story does'>
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <article key={title} className={styles.feature}>
            <Icon size={22} aria-hidden />
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </section>

      <section className={styles.demo}>
        { }
        <video src={mediaUrl('videos/demo.mp4', 'video')} poster={mediaUrl('images/one.jpg')} controls playsInline preload='none' />
      </section>

      <section className={styles.closing}>
        <h2>Your story is already happening.</h2>
        <p>Start writing it down, one question at a time.</p>
        <Link href='/signup' className='btn'>
          Begin today
        </Link>
      </section>
    </div>
  );
}
