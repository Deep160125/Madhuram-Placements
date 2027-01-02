import mongoose from 'mongoose';
import { connectToDatabase, disconnectFromDatabase } from '../db/mongo.ts';
import * as allModels from '../models/index.ts';
import { ReferralModel } from '../models/referral.model.ts';

const SHOULD_APPLY = process.argv.includes('--apply');

function sameKey(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((k) => a[k] === b[k]);
}

async function inspectAllModelIndexConflicts(): Promise<void> {
  const db = mongoose.connection.db!;
  const existingCols = new Set((await db.listCollections().toArray()).map((c) => c.name));

  const modelEntries = Object.entries(allModels)
    .filter(([name, value]) => name.endsWith('Model') && typeof value === 'function' && 'createIndexes' in value)
    .map(([name, value]) => [name, value as mongoose.Model<unknown>] as const);

  console.info('\n[All Models Index Check]');
  let conflicts = 0;
  for (const [, model] of modelEntries) {
    const colName = model.collection.collectionName;
    if (!existingCols.has(colName)) continue;

    const existingIndexes = await model.collection.indexes();
    const schemaIndexes = model.schema.indexes();

    for (const [keySpec, opts] of schemaIndexes) {
      const existing = existingIndexes.find((idx) => sameKey(idx.key, keySpec));
      if (!existing) continue;

      const wantUnique = Boolean(opts?.unique);
      const hasUnique = Boolean(existing.unique);
      const wantSparse = Boolean(opts?.sparse);
      const hasSparse = Boolean(existing.sparse);

      if (wantUnique !== hasUnique || wantSparse !== hasSparse) {
        conflicts += 1;
        console.warn(
          `  CONFLICT in ${colName}.${existing.name}: ` +
            `existing={unique:${hasUnique}, sparse:${hasSparse}} vs ` +
            `schema={unique:${wantUnique}, sparse:${wantSparse}} key=${JSON.stringify(keySpec)}`
        );
      }
    }
  }
  if (conflicts === 0) {
    console.info('  No schema vs Atlas index option conflicts detected.');
  }
}

async function main(): Promise<void> {
  await connectToDatabase();
  const collection = ReferralModel.collection;

  const existingIndexes = await collection.indexes();
  console.info('\n[referrals] Existing indexes:');
  for (const idx of existingIndexes) {
    console.info(
      `  - ${idx.name}: key=${JSON.stringify(idx.key)} unique=${Boolean(idx.unique)} sparse=${Boolean(idx.sparse)}`
    );
  }

  // Check duplicate non-null referredUserId values
  const duplicates = await collection
    .aggregate<{ _id: unknown; count: number; recordIds: unknown[] }>([
      { $match: { referredUserId: { $ne: null, $exists: true } } },
      {
        $group: {
          _id: '$referredUserId',
          count: { $sum: 1 },
          recordIds: { $push: '$_id' },
        },
      },
      { $match: { count: { $gt: 1 } } },
    ])
    .toArray();

  const missingOrNullCount = await collection.countDocuments({
    $or: [{ referredUserId: { $exists: false } }, { referredUserId: null }],
  });
  const totalCount = await collection.countDocuments();

  console.info(`\n[referrals] Total documents: ${totalCount}`);
  console.info(`[referrals] Missing/null referredUserId documents: ${missingOrNullCount}`);
  console.info(`[referrals] Duplicate non-null referredUserId groups: ${duplicates.length}`);

  if (duplicates.length > 0) {
    console.error('\n[STOPPED] Duplicate non-null referredUserId values found. Manual review required:');
    for (const dup of duplicates) {
      console.error(`  referredUserId=${String(dup._id)} count=${dup.count} recordIds=${dup.recordIds.map(String).join(', ')}`);
    }
    process.exitCode = 1;
    return;
  }

  const target = existingIndexes.find((idx) => idx.name === 'referredUserId_1');
  const alreadyMatches =
    Boolean(target) &&
    sameKey(target!.key, { referredUserId: 1 }) &&
    Boolean(target!.unique) === true &&
    Boolean(target!.sparse) === true;

  if (alreadyMatches) {
    console.info('\n[No-op] Index "referredUserId_1" already matches { key: { referredUserId: 1 }, unique: true, sparse: true }.');
  } else if (!SHOULD_APPLY) {
    console.info('\n[Dry-run] Zero duplicates found. Re-run with --apply to drop ONLY "referredUserId_1" and recreate with unique: true, sparse: true.');
  } else {
    if (target) {
      console.info('\n[Applying] Dropping conflicting index "referredUserId_1"...');
      await collection.dropIndex('referredUserId_1');
    }
    console.info('[Applying] Creating index "referredUserId_1" ({ referredUserId: 1 }, { unique: true, sparse: true })...');
    await collection.createIndex(
      { referredUserId: 1 },
      { name: 'referredUserId_1', unique: true, sparse: true }
    );
    const updatedIndexes = await collection.indexes();
    const finalIdx = updatedIndexes.find((idx) => idx.name === 'referredUserId_1');
    console.info('\n[Verified] Final referredUserId_1 definition:', JSON.stringify(finalIdx));
  }

  await inspectAllModelIndexConflicts();
}

main()
  .catch((err) => {
    console.error('[Index Fix FAILED]', err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectFromDatabase();
  });
