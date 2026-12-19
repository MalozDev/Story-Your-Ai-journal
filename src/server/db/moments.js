import 'server-only';
import { ObjectId } from 'mongodb';
import { getDb } from './mongodb';

// A moment is one memory: a daily answer, a captured moment, a day report,
// a dream, or something recalled while time travelling.

let indexesReady;

async function momentsCollection() {
  const db = await getDb();
  const moments = db.collection('moments');
  indexesReady ??= Promise.all([
    moments.createIndex({ userId: 1, occurredAt: -1 }),
    moments.createIndex({ userId: 1, kind: 1, createdAt: -1 }),
    moments.createIndex({ userId: 1, chapterId: 1 }),
  ]);
  await indexesReady;
  return moments;
}

const oid = (id) => (id instanceof ObjectId ? id : new ObjectId(id));

export function toPublicMoment(m) {
  if (!m) return null;
  return {
    id: m._id.toString(),
    kind: m.kind,
    text: m.text ?? '',
    prompt: m.prompt ?? null,
    title: m.title ?? null,
    summary: m.summary ?? null,
    occurredAt: m.occurredAt?.toISOString() ?? null,
    precision: m.precision ?? 'day',
    people: m.people ?? [],
    places: m.places ?? [],
    mood: m.mood ?? null,
    themes: m.themes ?? [],
    symbols: m.symbols ?? [],
    photos: m.photos ?? [],
    audio: m.audio ?? null,
    chapterId: m.chapterId?.toString() ?? null,
    followUps: m.followUps ?? [],
    processed: Boolean(m.processed),
    createdAt: m.createdAt.toISOString(),
  };
}

export async function insertMoment(userId, moment) {
  const moments = await momentsCollection();
  const doc = { ...moment, userId: oid(userId), processed: false, createdAt: new Date() };
  const { insertedId } = await moments.insertOne(doc);
  return { ...doc, _id: insertedId };
}

export async function updateMoment(userId, id, fields) {
  const moments = await momentsCollection();
  await moments.updateOne({ _id: oid(id), userId: oid(userId) }, { $set: fields });
}

export async function findMoment(userId, id) {
  if (!ObjectId.isValid(id)) return null;
  const moments = await momentsCollection();
  return moments.findOne({ _id: oid(id), userId: oid(userId) });
}

export async function deleteMoment(userId, id) {
  const moments = await momentsCollection();
  const { deletedCount } = await moments.deleteOne({ _id: oid(id), userId: oid(userId) });
  return deletedCount === 1;
}

export async function listMoments(userId, { kind, excludeKind, chapterId, year, limit = 200 } = {}) {
  const moments = await momentsCollection();
  const query = { userId: oid(userId) };
  if (kind) query.kind = kind;
  if (excludeKind) query.kind = { $ne: excludeKind };
  if (chapterId) query.chapterId = oid(chapterId);
  if (year) {
    query.occurredAt = { $gte: new Date(Date.UTC(year, 0, 1)), $lt: new Date(Date.UTC(year + 1, 0, 1)) };
  }
  return moments.find(query).sort({ occurredAt: -1, createdAt: -1 }).limit(limit).toArray();
}

export async function recentMoments(userId, limit = 20) {
  const moments = await momentsCollection();
  return moments.find({ userId: oid(userId) }).sort({ createdAt: -1 }).limit(limit).toArray();
}

/** Number of (non-dream) moments per year: drives the life map. */
export async function momentCountsByYear(userId) {
  const moments = await momentsCollection();
  const rows = await moments
    .aggregate([
      { $match: { userId: oid(userId), kind: { $ne: 'dream' }, occurredAt: { $type: 'date' } } },
      { $group: { _id: { $year: '$occurredAt' }, count: { $sum: 1 } } },
    ])
    .toArray();
  return Object.fromEntries(rows.map((r) => [r._id, r.count]));
}

/** Days (YYYY-MM-DD, UTC) with at least one entry, newest first: for the streak. */
export async function entryDays(userId, limit = 400) {
  const moments = await momentsCollection();
  const rows = await moments
    .aggregate([
      { $match: { userId: oid(userId) } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } } },
      { $sort: { _id: -1 } },
      { $limit: limit },
    ])
    .toArray();
  return rows.map((r) => r._id);
}

export async function countMoments(userId) {
  const moments = await momentsCollection();
  return moments.countDocuments({ userId: oid(userId) });
}

/** How often each dream symbol appears, most frequent first. */
export async function dreamSymbolCounts(userId) {
  const moments = await momentsCollection();
  return moments
    .aggregate([
      { $match: { userId: oid(userId), kind: 'dream' } },
      { $unwind: '$symbols' },
      { $group: { _id: { $toLower: '$symbols' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 12 },
    ])
    .toArray()
    .then((rows) => rows.map((r) => ({ symbol: r._id, count: r.count })));
}
