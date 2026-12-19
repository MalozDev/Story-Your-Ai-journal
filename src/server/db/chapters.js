import 'server-only';
import { ObjectId } from 'mongodb';
import { getDb } from './mongodb';

// A chapter is one period of a life ("Childhood in Lagos", "University years").
// Its narrative is written by the engine from the chapter's moments, in the
// user's voice, unless the user has locked it.

async function chaptersCollection() {
  const db = await getDb();
  return db.collection('chapters');
}

const oid = (id) => (id instanceof ObjectId ? id : new ObjectId(id));

export function toPublicChapter(c) {
  if (!c) return null;
  return {
    id: c._id.toString(),
    title: c.title,
    startYear: c.startYear ?? null,
    endYear: c.endYear ?? null,
    narrative: c.narrative ?? '',
    momentCount: c.momentCount ?? 0,
    locked: Boolean(c.locked),
    stale: Boolean(c.stale),
    updatedAt: c.updatedAt?.toISOString() ?? null,
  };
}

export async function listChapters(userId) {
  const chapters = await chaptersCollection();
  return chapters
    .find({ userId: oid(userId) })
    .sort({ startYear: 1, createdAt: 1 })
    .toArray();
}

export async function findChapter(userId, id) {
  if (!ObjectId.isValid(id)) return null;
  const chapters = await chaptersCollection();
  return chapters.findOne({ _id: oid(id), userId: oid(userId) });
}

export async function createChapter(userId, { title, startYear, endYear }) {
  const chapters = await chaptersCollection();
  const now = new Date();
  const doc = {
    userId: oid(userId),
    title,
    startYear: startYear ?? null,
    endYear: endYear ?? startYear ?? null,
    narrative: '',
    momentCount: 0,
    locked: false,
    stale: true,
    createdAt: now,
    updatedAt: now,
  };
  const { insertedId } = await chapters.insertOne(doc);
  return { ...doc, _id: insertedId };
}

export async function updateChapter(userId, id, fields) {
  const chapters = await chaptersCollection();
  await chapters.updateOne(
    { _id: oid(id), userId: oid(userId) },
    { $set: { ...fields, updatedAt: new Date() } },
  );
}

/** A new moment joined the chapter: widen its years and mark it for rewriting. */
export async function noteMomentAdded(userId, id, year) {
  const chapters = await chaptersCollection();
  const update = { $inc: { momentCount: 1 }, $set: { stale: true, updatedAt: new Date() } };
  if (year) {
    update.$min = { startYear: year };
    update.$max = { endYear: year };
  }
  await chapters.updateOne({ _id: oid(id), userId: oid(userId) }, update);
}

export async function noteMomentRemoved(userId, id) {
  const chapters = await chaptersCollection();
  await chapters.updateOne(
    { _id: oid(id), userId: oid(userId) },
    { $inc: { momentCount: -1 }, $set: { stale: true, updatedAt: new Date() } },
  );
}
