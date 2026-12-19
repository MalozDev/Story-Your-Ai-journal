import 'server-only';

// Used when no AI is configured: hand-written questions that still follow the
// same plan (today / gap / thread) so the journal works from day one.

const TODAY = [
  'What is one moment from today you want to remember in ten years?',
  'Who did you talk to today, and what stayed with you from it?',
  'What made you smile today, even a little?',
  'What was the hardest part of today, and how did you get through it?',
  'Describe where you are right now: what can you see and hear?',
  'What did you learn today, about anything?',
  'What are you looking forward to this week?',
];

const LIFE = [
  'Describe the home you grew up in. What room do you remember most?',
  'Who was your best friend as a child, and what did you do together?',
  'What is your earliest memory?',
  'Tell me about a teacher who changed something in you.',
  'What did a normal Saturday look like when you were twelve?',
  'What was the first thing you ever saved money for?',
  'Tell me about a time you were really brave.',
  'Which song takes you straight back to a certain year? Where does it take you?',
  'Describe a meal from your childhood that you can still taste.',
  'What did your parents or guardians do for work, and how did it shape your home?',
  'Tell me about the first time you left home for a long time.',
  'Who is someone you lost touch with that you still think about?',
];

const pick = (list, seed) => list[Math.abs(seed) % list.length];

const seedFor = (day) => [...day].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0), 7) | 0;

export function fallbackQuestions(day, { emptyYears = [] } = {}) {
  const seed = seedFor(day);
  const items = [{ text: pick(TODAY, seed), kind: 'today', focusYear: null }];
  if (emptyYears.length) {
    const year = emptyYears[Math.abs(seed) % emptyYears.length];
    items.push({ text: `Take me back to ${year}. Where were you living, and what filled your days?`, kind: 'gap', focusYear: year });
  } else {
    items.push({ text: pick(LIFE, seed + 3), kind: 'gap', focusYear: null });
  }
  items.push({ text: pick(LIFE, seed + 7), kind: 'thread', focusYear: null });
  return items;
}

export function fallbackQuestion(day, index) {
  return { text: pick(LIFE, seedFor(day) + 11 + index * 5), kind: 'thread', focusYear: null };
}

const REPORT_STEPS = [
  'What happened today? Start anywhere.',
  'How did that make you feel?',
  'Who else was part of your day?',
  "What's one small win from today, or something you're grateful for?",
  "Thank you. That's a good page for today. Save it whenever you're ready.",
];

const TRAVEL_STEPS = (focus) => [
  `Let's go back to ${focus || 'that time'}. Where were you living, and who was around you?`,
  'Picture an ordinary day back then. What did the morning look like?',
  'What sounds, smells or music do you connect with that time?',
  'Who mattered most to you then, and what were they like?',
  'Is there one moment from that time you never want to forget? Tell it slowly.',
  "Thank you for taking me there. Save this whenever you're ready, or keep going.",
];

/** The next scripted interviewer line, by how many answers the user has given. */
export function fallbackInterviewLine(mode, focus, userTurns) {
  const steps = mode === 'report' ? REPORT_STEPS : TRAVEL_STEPS(focus);
  return steps[Math.min(userTurns, steps.length - 1)];
}

const STAGES = [
  [0, 12, 'Childhood'],
  [13, 19, 'Teenage years'],
  [20, 29, 'My twenties'],
  [30, 39, 'My thirties'],
  [40, 49, 'My forties'],
  [50, 59, 'My fifties'],
  [60, 69, 'My sixties'],
  [70, 120, 'Later years'],
];

/**
 * Without the AI engine, moments are filed into life-stage chapters by age
 * (or by decade when the birth year is unknown).
 */
export function lifeStageChapter(year, birthYear) {
  if (birthYear && year >= birthYear) {
    const age = year - birthYear;
    const [from, to, title] = STAGES.find(([a, b]) => age >= a && age <= b) ?? STAGES.at(-1);
    return { title, startYear: birthYear + from, endYear: birthYear + to };
  }
  const decade = Math.floor(year / 10) * 10;
  return { title: `The ${decade}s`, startYear: decade, endYear: decade + 9 };
}

/** Without the AI engine, a chapter is the person's own entries, oldest first. */
export function fallbackNarrative(moments) {
  return moments
    .map((m) => (m.text || '').trim())
    .filter(Boolean)
    .join('\n\n');
}
