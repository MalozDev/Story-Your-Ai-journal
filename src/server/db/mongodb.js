import 'server-only';
import { MongoClient } from 'mongodb';

// One MongoClient per server process. In development the module is re-evaluated
// on every hot reload, so the connection promise is cached on globalThis.
const globalForMongo = globalThis;

function getClientPromise() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to .env.local (see .env.example).');
  }

  if (!globalForMongo._mongoClientPromise) {
    globalForMongo._mongoClientPromise = new MongoClient(uri).connect();
  }
  return globalForMongo._mongoClientPromise;
}

export async function getDb() {
  const client = await getClientPromise();
  return client.db(process.env.MONGODB_DB || 'mystory');
}
