# Story: your AI journal

Story asks you a few good questions every day, listens (typed or spoken), and
slowly writes **the story of your whole life** in your own words: chapters,
a timeline of every year, and a story you can play back.

Built with **Next.js 16** (App Router), **Auth.js** (email + password),
**MongoDB**, **Cloudinary** (photos and voice notes) and the **Claude API**
(the story engine), and deployed on **Vercel**.

## Features

| Screen | Route | What it does |
| --- | --- | --- |
| Today | `/today` | Three daily questions (about today, a quiet year of your past, a thread you mentioned), streak and "% of your life told" |
| Capture | `/capture` | Keep a moment from today, a specific day or any year, with photos and voice |
| Report my day | `/report` | A short evening chat that becomes today's diary page |
| Dreams | `/dreams` | Dream journal, kept apart from the life story, with recurring symbols |
| Timeline | `/timeline` | Life map (one tile per year, brighter = better told) and every moment by year |
| Time travel | `/time-travel` | Pick an age, year or place and get gently interviewed about it |
| My story | `/story` | Chapters the engine writes from your moments; read, edit, lock, rewrite |
| Play | `/story/play` | Full-screen playback, chapter by chapter, with your photos and optional read-aloud |
| Ask | `/story/ask` | Ask questions about your past, answered only from your entries |
| Me | `/me` | Profile, journal template, question style, sign out |

### Journal templates

Sign-up asks for gender and suggests a template, and the whole page previews it
before you pick. Change it any time in **Me**.

| Template | Suggested for | Feel |
| --- | --- | --- |
| Bloom | Female | Tender and hopeful: rose and lavender, italic serif |
| Harbor | Male | Grounded and steady: deep sea blue and brass, strong serif |
| Linen | Prefer not to say | Calm and warm: paper, amber and sage |

The background also shifts with the time of day (morning, afternoon, evening, night).

### Voice

- **Dictation** uses the browser's built-in Web Speech API, which is free and needs
  no key. It works in Chrome, Edge and Safari. Spoken words are written into the entry.
- **Voice notes** are recorded with MediaRecorder and stored in Cloudinary. In
  browsers without speech recognition (such as Firefox), the recording is still
  attached, and Story asks for a short note about it instead.

## Install as an app and notifications

Story is a Progressive Web App: it installs to the home screen (Android, iPhone,
Windows, macOS, ChromeOS), opens full screen, and shows an offline page when there
is no connection.

- **Install:** Chrome, Edge and Android show *Install Story* in **Me**. On iPhone
  and iPad: Safari, then **Share**, then **Add to Home Screen**.
- **Daily reminders** (Web Push, free): turned on from **Me** or the prompt on Today.
  - Morning: today's question, at the user's chosen hour.
  - Evening check-in: *Report my day*, skipped if they already wrote that day.
  - Times follow each person's own time zone, and each reminder is sent at most once a day.
- On iPhone, notifications work once Story is added to the home screen (iOS 16.4+).

How it works:

| Piece | File |
| --- | --- |
| Manifest | `src/app/manifest.js` |
| Icons (generated at build) | `src/app/icons/[variant]/route.jsx`, `src/app/apple-icon.jsx` |
| Service worker (push, offline page, static asset cache; never caches journal pages) | `public/sw.js` |
| Install and push hooks | `src/components/pwa/` |
| Subscriptions (`pushSubscriptions` collection) and sending | `src/server/db/push.js`, `src/server/push.js` |
| Who is due a reminder this hour | `src/server/reminders.js` |
| Hourly trigger | `GET /api/cron/reminders` with `Authorization: Bearer CRON_SECRET` |

The hourly trigger runs from **GitHub Actions** (`.github/workflows/reminders.yml`),
which is free and works on any Vercel plan. Add two repository secrets:
`STORY_URL` (your deployed URL) and `CRON_SECRET` (same value as in Vercel). On
Vercel Pro you can use a Vercel Cron instead: it sends the same header automatically.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev                  # http://localhost:3000
```

| Script                 | What it does                                               |
| ---------------------- | ---------------------------------------------------------- |
| `npm run dev`          | Start the dev server                                       |
| `npm run build`        | Production build                                           |
| `npm start`            | Serve the production build                                 |
| `npm run lint`         | ESLint (Next.js core-web-vitals rules)                     |
| `npm run media:upload` | Upload `public/media` to Cloudinary (`mystory/static/...`) |

## Environment variables

| Variable            | Description                                                                 |
| ------------------- | --------------------------------------------------------------------------- |
| `MONGODB_URI`       | MongoDB Atlas connection string (includes username and password)            |
| `MONGODB_DB`        | Database name (default `mystory`)                                           |
| `AUTH_SECRET`       | Secret that signs session cookies: `npx auth secret`                       |
| `AUTH_TRUST_HOST`   | `true` when self-hosting with `next start` (Vercel sets this automatically) |
| `CLOUDINARY_URL`    | `cloudinary://<api_key>:<api_secret>@<cloud_name>` from the Cloudinary dashboard |
| `ANTHROPIC_API_KEY` | Claude API key for the story engine (optional, see below)                   |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Web Push keys: `npx web-push generate-vapid-keys` |
| `VAPID_SUBJECT`     | Contact for push services, a `mailto:` or `https:` URL (optional)          |
| `CRON_SECRET`       | Protects `/api/cron/reminders`: `openssl rand -base64 32`                   |

The Cloudinary cloud name is read from `CLOUDINARY_URL` and is the only part
exposed to the browser.

## The story engine (`src/server/engine`)

Uses `claude-opus-5-5` with server-side refusal fallbacks enabled.

| File | Job |
| --- | --- |
| `questions.js` | Builds today's 3 questions once per day (in the user's time zone) from empty years, open threads and recent entries |
| `analyze.js` | After each save (in `after()`): title, summary, date, people, places, mood, dream symbols, chapter placement, follow-up questions |
| `chapters.js` | Rewrites a chapter's narrative in the user's voice when it has new moments (skips locked chapters) |
| `conversation.js` | Report-my-day and time-travel interviews (streamed), then composes the entry |
| `ask.js` | Answers questions from the user's own entries (streamed, prompt-cached) |
| `fallback.js` | Built-in question bank and scripted interviews used when no key is set |

**Without `ANTHROPIC_API_KEY`** everything still works: questions come from the
built-in bank, interviews follow a script, and entries are saved. Chapters and
Ask my story need the key, and once it's added the engine starts processing
new entries.

## Project structure

```
src/
├── app/
│   ├── (marketing)/            /                      landing page
│   ├── (auth)/                 /login, /signup
│   ├── (setup)/onboarding/     3 quick questions after sign-up
│   ├── (app)/                  signed-in area (every page calls requireUser())
│   │   ├── today/ capture/ report/ dreams/ timeline/ time-travel/ me/
│   │   └── story/              chapters, [chapterId], play, ask
│   ├── api/
│   │   ├── auth/[...nextauth]/ Auth.js handlers
│   │   ├── uploads/signature/  signs direct-to-Cloudinary uploads
│   │   └── engine/             converse + ask (streaming)
│   └── layout.jsx              fonts, theme cookie, providers
├── components/                 UI by feature (CSS Modules)
│   ├── shell/                  AppShell, BottomNav, PageHeader, Daypart
│   ├── entry/                  MomentComposer, MomentCard, Conversation, ...
│   ├── today/ timeline/ story/ me/ onboarding/ auth/ landing/
│   ├── ui/                     AudioRecorder, PhotoPicker
│   └── hooks/useDictation.js   free speech-to-text
├── server/                     server-only code
│   ├── auth.js                 Auth.js config, requireUser()
│   ├── engine/                 the story engine (above)
│   ├── actions/                server actions
│   └── db/                     users, moments, chapters, dailyQuestions
├── lib/                        themes, dates, validation, media helpers
└── styles/globals.css          design tokens for the three templates
```

## Data model (MongoDB)

- `users`: profile, gender, template, life title, birth year, question style, open story threads
- `moments`: every entry (`daily`, `moment`, `report`, `dream`, `timetravel`) with text, photos, audio and the engine's analysis
- `chapters`: title, year span, narrative, `locked` and `stale` flags
- `dailyQuestions`: one document per user per day
- `pushSubscriptions`: one document per device that turned on reminders

## Deploying to Vercel

1. Import the GitHub repo in Vercel (it detects Next.js, so no config is needed).
2. Add every variable above under **Settings → Environment Variables**.
3. In MongoDB Atlas **Network Access**, allow Vercel to connect. Vercel's IPs are
   dynamic, so allow `0.0.0.0/0` or use the Atlas–Vercel integration.

CI (`.github/workflows/ci.yml`) runs lint and build on every push and pull request.
