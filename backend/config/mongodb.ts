import { MongoClient } from 'mongodb';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import dns from 'dns';
dotenv.config({ path: path.resolve(__dirname, '../../.env.local') });

const uri = process.env.DATABASE_URL || "";
const options = {};

let client;
let clientPromise: Promise<MongoClient>;

if (!uri || (process.env.NODE_ENV === 'production' && uri.includes('localhost'))) {
  // Prevent crash during Next.js build when using localhost on Vercel
  clientPromise = Promise.resolve({ db: () => ({ collection: () => ({}) }) } as any);
} else if (process.env.NODE_ENV === 'development') {
  let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
  };

  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options);
    globalWithMongo._mongoClientPromise = client.connect().catch(err => {
      console.warn("Local DB connection failed, ignoring for now.");
      return { db: () => ({}) } as any;
    });
  }
  clientPromise = globalWithMongo._mongoClientPromise;
} else {
  client = new MongoClient(uri, options);
  clientPromise = client.connect().catch(err => {
    console.warn("Production DB connection failed during build, ignoring for now.");
    return { db: () => ({}) } as any;
  });
}

export default clientPromise;

let isConnected = false;

export const connectToDatabase = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const currentUri = process.env.DATABASE_URL || uri;
  try {
    if (!currentUri) {
      throw new Error('Invalid/Missing environment variable: "DATABASE_URL"');
    }

    try {
      await mongoose.connect(currentUri, { serverSelectionTimeoutMS: 6000 });
    } catch (connErr: unknown) {
      const msg = connErr instanceof Error ? connErr.message : String(connErr);
      if (msg.includes('querySrv')) {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        await mongoose.connect(currentUri, { serverSelectionTimeoutMS: 6000 });
      } else {
        throw connErr;
      }
    }
    isConnected = true;
    console.log('Mongoose connected successfully');
  } catch (error) {
    isConnected = false;
    console.error('Mongoose connection error:', error);
    throw error;
  }
};
