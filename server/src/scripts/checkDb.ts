import mongoose from 'mongoose';
import { disconnectFromDatabase, pingDatabase } from '../db/mongo.ts';
import * as allModels from '../models/index.ts';
import { NotificationModel } from '../models/system.model.ts';

async function main(): Promise<void> {
  const result = await pingDatabase();
  if (!result.ok) {
    console.error('[DB Check FAILED]', result.error);
    process.exitCode = 1;
    return;
  }

  console.info(`[DB Check OK] Connected & ping succeeded on database "${result.database}".`);

  // Safe index initialization — createIndexes() never drops existing indexes or data
  const modelEntries = Object.entries(allModels)
    .filter(([name, value]) => name.endsWith('Model') && typeof value === 'function' && 'createIndexes' in value)
    .map(([name, value]) => [name, value as mongoose.Model<unknown>] as const);

  console.info('[Indexes] Ensuring indexes for all registered Mongoose models...');
  for (const [exportName, model] of modelEntries) {
    await model.createIndexes();
    const indexes = await model.collection.indexes();
    console.info(`  - ${model.collection.collectionName} (${exportName}): ${indexes.length} index(es)`);
  }

  // List existing collections safely (read-only)
  const db = mongoose.connection.db!;
  const collections = await db.listCollections().toArray();
  console.info(
    `[Collections] Existing (${collections.length}): ${collections.map((c) => c.name).sort().join(', ') || '(none)'}`
  );

  // Safe temporary read/write round-trip using a uniquely tagged notification document, cleaned up in finally
  const testDoc = await NotificationModel.create({
    channel: 'in_app',
    eventType: '__atlas_connectivity_check__',
    title: 'Temporary connectivity verification',
    message: 'Safe read/write check — deleted immediately.',
    status: 'pending',
  });
  try {
    const readBack = await NotificationModel.findById(testDoc._id).lean();
    if (!readBack) {
      throw new Error('Write succeeded but read-back returned null.');
    }
    console.info('[Read/Write Check OK] Temporary test document written and read back.');
  } finally {
    await NotificationModel.deleteOne({ _id: testDoc._id });
    console.info('[Cleanup OK] Temporary test document removed.');
  }
}

main()
  .catch((err) => {
    console.error('[DB Check FAILED]', err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectFromDatabase();
  });
