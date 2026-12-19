import { z } from 'zod';
import { THEME_IDS } from './themes';

// Shared between client forms and server actions.

export const GENDER_IDS = ['female', 'male', 'unspecified'];

export const signUpSchema = z.object({
  name: z.string().trim().min(1, 'Please tell us your name').max(80),
  email: z.email('Please enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters').max(128),
  gender: z.enum(GENDER_IDS, { error: 'Please choose an option' }),
  timezone: z.string().trim().max(64).optional(),
});

export const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const onboardingSchema = z.object({
  lifeTitle: z.string().trim().max(120).optional().default(''),
  birthYear: z.coerce
    .number()
    .int()
    .min(1900)
    .max(new Date().getFullYear(), 'That year is in the future')
    .optional(),
  questionStyle: z.enum(['gentle', 'curious', 'playful', 'direct']).default('gentle'),
});

export const settingsSchema = z.object({
  name: z.string().trim().min(1).max(80),
  gender: z.enum(GENDER_IDS),
  theme: z.enum(THEME_IDS),
  lifeTitle: z.string().trim().max(120).optional().default(''),
  birthYear: z.coerce.number().int().min(1900).max(new Date().getFullYear()).optional(),
  questionStyle: z.enum(['gentle', 'curious', 'playful', 'direct']),
});

export const MOMENT_KINDS = ['daily', 'moment', 'report', 'dream', 'timetravel'];

const mediaRef = z.object({
  publicId: z.string().min(1),
  url: z.url(),
});

export const momentSchema = z
  .object({
    kind: z.enum(MOMENT_KINDS).default('moment'),
    text: z.string().trim().max(20000).default(''),
    prompt: z.string().trim().max(500).optional(),
    questionId: z.string().max(64).optional(),
    when: z.enum(['today', 'date', 'year']).default('today'),
    date: z.string().optional(), // YYYY-MM-DD when when === 'date'
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    photos: z.array(mediaRef).max(10).default([]),
    audio: mediaRef
      .extend({
        duration: z.number().nonnegative().max(60 * 60).optional(),
        transcribed: z.boolean().default(false),
      })
      .nullable()
      .default(null),
  })
  .refine((m) => m.text.length > 0 || m.audio || m.photos.length > 0, {
    message: 'Write something, record your voice or add a photo.',
  });


export const conversationSchema = z.object({
  mode: z.enum(['report', 'timetravel']),
  focus: z.string().trim().max(120).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(8000),
      }),
    )
    .min(1)
    .max(60),
});

const reminderSetting = z.object({ on: z.boolean(), hour: z.number().int().min(0).max(23) });
export const remindersSchema = z.object({ morning: reminderSetting, evening: reminderSetting });

export const pushSubscriptionSchema = z.object({
  endpoint: z.url().max(1000),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});
