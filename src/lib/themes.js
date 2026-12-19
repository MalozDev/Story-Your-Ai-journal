// Journal templates. Gender only *suggests* one at sign-up; users can switch any time.

export const THEMES = {
  bloom: {
    id: 'bloom',
    name: 'Bloom',
    mood: 'Tender and hopeful, like morning light',
    swatches: ['#fbf4f2', '#c25f7a', '#8f74bd'],
  },
  harbor: {
    id: 'harbor',
    name: 'Harbor',
    mood: 'Grounded and steady, like an evening by the sea',
    swatches: ['#f1f0eb', '#2f5d7c', '#b0823c'],
  },
  linen: {
    id: 'linen',
    name: 'Linen',
    mood: 'Calm and warm, like a well-loved notebook',
    swatches: ['#f7f3ea', '#b5793b', '#5f7f6b'],
  },
};

export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'linen';
export const THEME_COOKIE = 'story-theme';

export const GENDERS = [
  { id: 'female', label: 'Female', theme: 'bloom' },
  { id: 'male', label: 'Male', theme: 'harbor' },
  { id: 'unspecified', label: 'Prefer not to say', theme: 'linen' },
];

export const themeForGender = (gender) =>
  GENDERS.find((g) => g.id === gender)?.theme ?? DEFAULT_THEME;

export const isTheme = (value) => THEME_IDS.includes(value);
