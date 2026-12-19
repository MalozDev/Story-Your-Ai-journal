import 'server-only';
import { ObjectId } from 'mongodb';
import { getDb } from './mongodb';

let indexesReady;

async function subscriptionsCollection() {
  const db = await getDb();
  const subs = db.collection('pushSubscriptions');
  indexesReady ??= Promise.all([
    subs.createIndex({ endpoint: 1 }, { unique: true }),
    subs.createIndex({ userId: 1 }),
  ]);
  await indexesReady;
  return subs;
}

const oid = (id) => (id instanceof ObjectId ? id : new ObjectId(id));

/** One document per browser/device. Re-subscribing the same device moves it to this user. */
export async function savePushSubscription(userId, { endpoint, keys }, userAgent = '') {
  const subs = await subscriptionsCollection();
  await subs.updateOne(
    { endpoint },
    {
      $set: { userId: oid(userId), keys, userAgent: userAgent.slice(0, 200), updatedAt: new Date() },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true },
  );
}

export async function deletePushSubscription(userId, endpoint) {
  const subs = await subscriptionsCollection();
  await subs.deleteOne({ endpoint, userId: oid(userId) });
}

export async function deletePushSubscriptionByEndpoint(endpoint) {
  const subs = await subscriptionsCollection();
  await subs.deleteOne({ endpoint });
}

export async function listPushSubscriptions(userId) {
  const subs = await subscriptionsCollection();
  return subs.find({ userId: oid(userId) }).toArray();
}

/** Ids of every user who has at least one device subscribed. */
export async function subscribedUserIds() {
  const subs = await subscriptionsCollection();
  return subs.distinct('userId');
}
