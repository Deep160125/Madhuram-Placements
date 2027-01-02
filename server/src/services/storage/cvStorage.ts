import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getStorageConfig } from '../../config/env.ts';

export interface StoredCvResult {
  storageProvider: string;
  storedFileName: string;
  storageKey: string;
}

export interface CvStorageProvider {
  readonly providerName: string;
  save(buffer: Buffer, extension: string): Promise<StoredCvResult>;
  read(storageKey: string): Promise<Buffer>;
  remove(storageKey: string): Promise<void>;
}

/**
 * Private Local Filesystem Storage Adapter (Development / Single-Node).
 *
 * SECURITY:
 * - Files are written OUTSIDE `public/` and `dist/`, never served as static assets.
 * - Safe server-generated random filenames eliminate path traversal and collisions.
 * - Production deployments can swap this adapter for private S3 / Cloudflare R2.
 */
export class LocalPrivateCvStorage implements CvStorageProvider {
  readonly providerName = 'local_private';
  private readonly baseDir: string;

  constructor(baseDir?: string) {
    this.baseDir = path.resolve(baseDir || getStorageConfig().privateCvDir);
  }

  private resolveSafePath(storageKey: string): string {
    const cleanKey = path.basename(storageKey);
    const fullPath = path.resolve(this.baseDir, cleanKey);
    if (!fullPath.startsWith(this.baseDir + path.sep)) {
      throw new Error('Invalid storage key.');
    }
    return fullPath;
  }

  async save(buffer: Buffer, extension: string): Promise<StoredCvResult> {
    await fs.mkdir(this.baseDir, { recursive: true });
    const safeExt = extension.startsWith('.') ? extension.toLowerCase() : `.${extension.toLowerCase()}`;
    const storedFileName = `cv_${crypto.randomUUID()}${safeExt}`;
    const storageKey = storedFileName;
    const fullPath = this.resolveSafePath(storageKey);
    await fs.writeFile(fullPath, buffer, { flag: 'wx', mode: 0o600 });
    return {
      storageProvider: this.providerName,
      storedFileName,
      storageKey,
    };
  }

  async read(storageKey: string): Promise<Buffer> {
    const fullPath = this.resolveSafePath(storageKey);
    return fs.readFile(fullPath);
  }

  async remove(storageKey: string): Promise<void> {
    const fullPath = this.resolveSafePath(storageKey);
    await fs.rm(fullPath, { force: true });
  }
}

let defaultStorage: CvStorageProvider | null = null;

export function getCvStorage(): CvStorageProvider {
  if (!defaultStorage) {
    defaultStorage = new LocalPrivateCvStorage();
  }
  return defaultStorage;
}
