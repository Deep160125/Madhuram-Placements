import mongoose from 'mongoose';
import { getDatabaseConfig } from '../config/env.ts';

let activeConnectionPromise: Promise<typeof mongoose> | null = null;
let listenersAttached = false;

/**
 * Sanitises error messages so connection URIs or credentials are never written to logs.
 */
function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://[REDACTED]@')
    .replace(/password=[^&\s]+/gi, 'password=[REDACTED]');
}

function attachConnectionListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', sanitizeErrorMessage(err));
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected.');
  });
}

/**
 * Reusable centralized Mongoose connection manager.
 * - Fails clearly if MONGODB_URI or MONGODB_DATABASE are missing.
 * - Reuses existing connection pool across requests/calls.
 * - Never logs connection credentials.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (activeConnectionPromise) {
    return activeConnectionPromise;
  }

  const { mongodbUri, mongodbDatabase } = getDatabaseConfig();
  attachConnectionListeners();

  mongoose.set('strictQuery', true);

  activeConnectionPromise = mongoose
    .connect(mongodbUri, {
      dbName: mongodbDatabase,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 20000,
      autoIndex: process.env.NODE_ENV !== 'production',
    })
    .then((conn) => {
      console.info(`[MongoDB] Connected to database "${mongodbDatabase}".`);
      return conn;
    })
    .catch((err) => {
      activeConnectionPromise = null;
      throw new Error(
        `[MongoDB] Failed to connect to database "${mongodbDatabase}": ${sanitizeErrorMessage(err)}`
      );
    });

  return activeConnectionPromise;
}

export async function disconnectFromDatabase(): Promise<void> {
  activeConnectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export type MongoReadyStateLabel = 'disconnected' | 'connected' | 'connecting' | 'disconnecting' | 'unknown';

const READY_STATE_MAP: Record<number, MongoReadyStateLabel> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getMongoReadyStateLabel(): MongoReadyStateLabel {
  return READY_STATE_MAP[mongoose.connection.readyState] ?? 'unknown';
}

/**
 * Returns real MongoDB connectivity state for GET /api/health without ever exposing
 * connection URIs, hostnames, usernames, or passwords.
 */
export async function getDatabaseHealth(): Promise<{
  connected: boolean;
  state: MongoReadyStateLabel;
  database: string | null;
  pingOk: boolean;
}> {
  const state = getMongoReadyStateLabel();
  const db = mongoose.connection.db;
  if (mongoose.connection.readyState !== 1 || !db) {
    return {
      connected: false,
      state,
      database: null,
      pingOk: false,
    };
  }

  try {
    await db.admin().command({ ping: 1 });
    return {
      connected: true,
      state,
      database: db.databaseName,
      pingOk: true,
    };
  } catch {
    return {
      connected: false,
      state,
      database: db.databaseName,
      pingOk: false,
    };
  }
}

export async function pingDatabase(): Promise<{ ok: true; database: string } | { ok: false; error: string }> {
  try {
    const conn = await connectToDatabase();
    const db = conn.connection.db;
    if (!db) {
      return { ok: false, error: 'Database handle unavailable after connect.' };
    }
    await db.admin().command({ ping: 1 });
    return { ok: true, database: db.databaseName };
  } catch (err) {
    return { ok: false, error: sanitizeErrorMessage(err) };
  }
}
