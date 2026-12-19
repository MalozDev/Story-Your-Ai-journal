import 'server-only';
import { ObjectId } from 'mongodb';
import { getDb } from './mongodb';

// The daily questions for one user on one day (YYYY-MM-DD in their timezone).

let indexesReady;

async function questionsCollection() {
  const db = await getDb();
  const questions = db.collection('dailyQuestions');
  indexesReady ??= questions.createIndex({ userId: 1, day: 1 }, { unique: true });
  await indexesReady;
  return questions;
}

const oid = (id) => new ObjectId(id);

export async function findDailyQuestions(userId, day) {
  const questions = await questionsCollection();
  return questions.findOne({ userId: oid(userId), day });
}

/** Insert once per day; if another request won the race, return what it stored. */
export async function saveDailyQuestions(userId, day, items) {
  const questions = await questionsCollection();
  try {
    await questions.insertOne({ userId: oid(userId), day, items, createdAt: new Date() });
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }
  return findDailyQuestions(userId, day);
}

export async function markQuestionAnswered(userId, day, questionId, momentId) {
  const questions = await questionsCollection();
  await questions.updateOne(
    { userId: oid(userId), day, 'items.id': questionId },
    { $set: { 'items.$.momentId': momentId.toString() } },
  );
}

export async function replaceQuestion(userId, day, questionId, item) {
  const questions = await questionsCollection();
  await questions.updateOne(
    { userId: oid(userId), day, 'items.id': questionId },
    { $set: { 'items.$': item } },
  );
}
