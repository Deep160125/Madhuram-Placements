import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import zlib from 'node:zlib';
import { CandidateApplicationModel } from '../models/candidate.model.ts';
import { fetchJobsFromCrm, submitCandidateToCrm } from '../services/crm/crmAdapter.ts';
import {
  computeNormalizedTextFingerprint,
  computeSha256Hex,
  validateCvBuffer,
} from '../services/cv/cvFingerprint.ts';
import { LocalPrivateCvStorage } from '../services/storage/cvStorage.ts';
import { candidateProfileSchema, submitApplicationSchema } from '../utils/phase3Validation.ts';

function buildMinimalDocx(xmlText: string): Buffer {
  const nameBuf = Buffer.from('word/document.xml', 'utf8');
  const rawXml = Buffer.from(`<w:document><w:body><w:p><w:r><w:t>${xmlText}</w:t></w:r></w:p></w:body></w:document>`, 'utf8');
  const compressed = zlib.deflateRawSync(rawXml);
  const header = Buffer.alloc(30 + nameBuf.length);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0, 6);
  header.writeUInt16LE(8, 8); // deflate
  header.writeUInt32LE(compressed.length, 18);
  header.writeUInt32LE(rawXml.length, 22);
  header.writeUInt16LE(nameBuf.length, 26);
  header.writeUInt16LE(0, 28);
  nameBuf.copy(header, 30);
  return Buffer.concat([header, compressed]);
}

describe('Private CV Validation & Fingerprinting', () => {
  it('accepts a valid PDF buffer and computes deterministic SHA-256', () => {
    const pdf = Buffer.from('%PDF-1.4\n(Experienced Banking Relationship Manager) Tj\n%%EOF', 'latin1');
    const check = validateCvBuffer(pdf, 'resume.pdf', 'application/pdf', 5 * 1024 * 1024);
    assert.equal(check.ok, true);
    const hash1 = computeSha256Hex(pdf);
    const hash2 = computeSha256Hex(Buffer.from(pdf));
    assert.equal(hash1, hash2);
    assert.equal(hash1.length, 64);

    const textFp = computeNormalizedTextFingerprint(pdf, '.pdf');
    assert.ok(textFp && textFp.length === 64);
  });

  it('extracts normalized DOCX text fingerprint matching across formatting differences', () => {
    const docxA = buildMinimalDocx('Senior  Credit   Officer  Ahmedabad');
    const docxB = buildMinimalDocx('senior credit officer\n\nahmedabad');
    const vA = validateCvBuffer(
      docxA,
      'cv1.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      5 * 1024 * 1024
    );
    assert.equal(vA.ok, true);
    assert.notEqual(computeSha256Hex(docxA), computeSha256Hex(docxB));
    assert.equal(
      computeNormalizedTextFingerprint(docxA, '.docx'),
      computeNormalizedTextFingerprint(docxB, '.docx')
    );
  });

  it('rejects unsupported extensions, spoofed executables, and oversized files', () => {
    const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
    assert.equal(validateCvBuffer(exe, 'malware.pdf', 'application/pdf', 5 * 1024 * 1024).ok, false);
    assert.equal(validateCvBuffer(Buffer.from('%PDF-1.4'), 'script.exe', 'application/octet-stream', 5 * 1024 * 1024).ok, false);
    const big = Buffer.alloc(6 * 1024 * 1024);
    big.write('%PDF-');
    assert.equal(validateCvBuffer(big, 'huge.pdf', 'application/pdf', 5 * 1024 * 1024).ok, false);
  });
});

describe('Private Local CV Storage Adapter', () => {
  it('saves, reads, and deletes files privately with safe UUID filenames', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'mj-cv-test-'));
    const storage = new LocalPrivateCvStorage(tmpDir);
    const payload = Buffer.from('%PDF-1.4 test resume bytes');
    const saved = await storage.save(payload, '.pdf');
    assert.match(saved.storedFileName, /^cv_[0-9a-f-]+\.pdf$/);
    const readBack = await storage.read(saved.storageKey);
    assert.deepEqual(readBack, payload);
    await storage.remove(saved.storageKey);
    await fs.rm(tmpDir, { recursive: true, force: true });
  });
});

describe('Duplicate Application Unique Index Definition', () => {
  it('enforces uniqueness on (candidateIdentityId, jobId, cvSha256Hash) only', () => {
    const indexes = CandidateApplicationModel.schema.indexes();
    const uniq = indexes.find(([fields, opts]) =>
      opts?.unique &&
      fields.candidateIdentityId === 1 &&
      fields.jobId === 1 &&
      fields.cvSha256Hash === 1
    );
    assert.ok(uniq, 'Expected unique compound index on candidateIdentityId + jobId + cvSha256Hash');
  });
});

describe('CRM Adapter Safety (Isolated Mocked Tests)', () => {
  const sampleInput = {
    idempotencyKey: 'cand-123-abc',
    fullName: 'Test Candidate',
    email: 'test@example.com',
    mobile: '919876543210',
    fileName: 'cv.pdf',
    mimeType: 'application/pdf',
    fileBuffer: Buffer.from('%PDF-1.4'),
  };

  it('returns CRM_NOT_CONFIGURED honestly when endpoints are unset', async () => {
    const jobsRes = await fetchJobsFromCrm({ config: { timeoutMs: 2000 } });
    assert.equal(jobsRes.ok, false);
    assert.equal(jobsRes.code, 'CRM_NOT_CONFIGURED');
    assert.deepEqual(jobsRes.jobs, []);

    const subRes = await submitCandidateToCrm(sampleInput, { config: { timeoutMs: 2000 } });
    assert.equal(subRes.outcome, 'not_configured');
  });

  it('calls Add Candidate API exactly once when approved and returns CRM ID', async () => {
    let calls = 0;
    const mockFetch: typeof fetch = async () => {
      calls += 1;
      return new Response(JSON.stringify({ crmCandidateId: 'CRM-MOCK-99' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const res = await submitCandidateToCrm(sampleInput, {
      config: {
        baseUrl: 'https://crm.test.local',
        addCandidateEndpoint: '/candidates',
        apiKey: 'mock-key',
        timeoutMs: 2000,
      },
      fetchImpl: mockFetch,
    });
    assert.equal(calls, 1);
    assert.equal(res.outcome, 'succeeded');
    assert.equal(res.crmCandidateId, 'CRM-MOCK-99');
  });

  it('marks timeout as reconciliation_required and never retries blindly', async () => {
    let calls = 0;
    const mockFetch: typeof fetch = async () => {
      calls += 1;
      const err = new Error('aborted');
      err.name = 'AbortError';
      throw err;
    };

    const res = await submitCandidateToCrm(sampleInput, {
      config: {
        baseUrl: 'https://crm.test.local',
        addCandidateEndpoint: '/candidates',
        timeoutMs: 1000,
      },
      fetchImpl: mockFetch,
    });
    assert.equal(calls, 1);
    assert.equal(res.outcome, 'reconciliation_required');
  });

  it('marks HTTP 500 uncertainty as reconciliation_required', async () => {
    const mockFetch: typeof fetch = async () => new Response('Server error', { status: 500 });
    const res = await submitCandidateToCrm(sampleInput, {
      config: {
        baseUrl: 'https://crm.test.local',
        addCandidateEndpoint: '/candidates',
        timeoutMs: 1000,
      },
      fetchImpl: mockFetch,
    });
    assert.equal(res.outcome, 'reconciliation_required');
  });
});

describe('Phase 3 Request Validation', () => {
  it('validates candidate profile & application payloads cleanly', () => {
    assert.equal(
      candidateProfileSchema.safeParse({
        currentCity: 'Ahmedabad',
        state: 'Gujarat',
        totalExperienceYears: 3,
      }).success,
      true
    );
    assert.equal(
      submitApplicationSchema.safeParse({
        jobId: 'JOB-1001',
        jobTitle: 'Relationship Manager',
      }).success,
      true
    );
    assert.equal(submitApplicationSchema.safeParse({ jobId: '' }).success, false);
  });
});
