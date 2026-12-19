import 'server-only';
import { ObjectId } from 'mongodb';
import { getDb } from './mongodb';
import { normalizeReminders } from '@/lib/reminders';

let indexesReady;

async function usersCollection() {
  const db = await getDb();
  const users = db.collection('users');
  indexesReady ??= users.createIndex({ email: 1 }, { unique: true });
  await indexesReady;
  return users;
}

/** Shape of a user that is safe to send to the client (no password hash). */
export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    gender: user.gender ?? 'unspecified',
    theme: user.theme ?? 'linen',
    lifeTitle: user.lifeTitle ?? '',
    birthYear: user.birthYear ?? null,
    questionStyle: user.questionStyle ?? 'gentle',
    timezone: user.timezone ?? 'UTC',
    reminders: normalizeReminders(user.reminders),
    onboarded: Boolean(user.onboarded),
    createdAt: user.createdAt?.toISOString() ?? null,
  };
}

export async function findUserByEmail(email) {
  const users = await usersCollection();
  return users.findOne({ email: email.toLowerCase() });
}

export async function findUserById(id) {
  if (!ObjectId.isValid(id)) return null;
  const users = await usersCollection();
  return users.findOne({ _id: new ObjectId(id) });
}

export async function createUser({ passwordHash, ...profile }) {
  const users = await usersCollection();
  const now = new Date();
  const doc = {
    ...profile,
    email: profile.email.toLowerCase(),
    passwordHash,
    onboarded: false,
    // What the engine remembers between entries: open threads to follow up on
    story: { threads: [] },
    createdAt: now,
    lastLoginAt: now,
  };
  const { insertedId } = await users.insertOne(doc);
  return { ...doc, _id: insertedId };
}

export async function updateUser(id, fields) {
  const users = await usersCollection();
  await users.updateOne({ _id: new ObjectId(id) }, { $set: { ...fields, updatedAt: new Date() } });
}

export async function touchLastLogin(id) {
  await updateUser(id, { lastLoginAt: new Date() });
}

/** Replace the engine's list of open story threads (kept short). */
export async function setStoryThreads(id, threads) {
  await updateUser(id, { 'story.threads': threads.slice(0, 12) });
}

export async function getStoryThreads(id) {
  const user = await findUserById(id);
  return user?.story?.threads ?? [];
}
