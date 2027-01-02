import type mongoose from 'mongoose';
import { createApp } from './app.ts';
import { getAuthConfig, getServerPort } from './config/env.ts';
import { connectToDatabase } from './db/mongo.ts';
import * as models from './models/index.ts';

async function initializeIndexes(): Promise<void> {
  // Uses createIndexes() — NEVER syncIndexes() — so existing indexes/collections are never dropped.
  const modelList = Object.entries(models)
    .filter(([key, value]) => key.endsWith('Model') && typeof value === 'function' && 'createIndexes' in value)
    .map(([, value]) => value as mongoose.Model<unknown>);
  await Promise.all(modelList.map((model) => model.createIndexes()));
}

async function start(): Promise<void> {
  // Validate required backend config upfront and refuse to start listening if DB connection fails
  getAuthConfig();
  await connectToDatabase();
  await initializeIndexes();

  const port = getServerPort();
  const app = createApp();
  app.listen(port, () => {
    console.info(`[API] Server listening on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('[API Startup Failed]', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
