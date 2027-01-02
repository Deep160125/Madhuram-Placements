import crypto from 'node:crypto';
import path from 'node:path';
import zlib from 'node:zlib';

export interface ValidatedCvFile {
  extension: '.pdf' | '.doc' | '.docx';
  mimeType: string;
}

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const ALLOWED_MIME_TYPES: Record<'.pdf' | '.doc' | '.docx', string[]> = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword', 'application/octet-stream'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip',
    'application/octet-stream',
  ],
};

/**
 * Validates actual file magic bytes, filename extension, and declared MIME type.
 * Blocks executables, scripts, and disguised payloads.
 */
export function validateCvBuffer(
  buffer: Buffer,
  originalFileName: string,
  declaredMimeType: string,
  maxBytes: number
): { ok: true; file: ValidatedCvFile } | { ok: false; message: string } {
  if (!buffer || buffer.length === 0) {
    return { ok: false, message: 'Uploaded file is empty.' };
  }
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      message: `Resume file exceeds the maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }

  const ext = path.extname(originalFileName).toLowerCase() as '.pdf' | '.doc' | '.docx';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return { ok: false, message: 'Only PDF, DOC, and DOCX resume files are supported.' };
  }

  const mime = (declaredMimeType || '').toLowerCase().trim();
  if (mime && !ALLOWED_MIME_TYPES[ext].includes(mime)) {
    return { ok: false, message: 'File MIME type does not match the resume format.' };
  }

  // Reject Windows PE / ELF / script headers immediately
  if (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) {
    return { ok: false, message: 'Executable files are not allowed.' };
  }
  if (buffer.length >= 4 && buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
    return { ok: false, message: 'Executable files are not allowed.' };
  }

  // Verify magic bytes matching the declared extension
  if (ext === '.pdf') {
    const isPdf = buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    if (!isPdf) {
      return { ok: false, message: 'Invalid PDF file content.' };
    }
    return { ok: true, file: { extension: '.pdf', mimeType: 'application/pdf' } };
  }

  if (ext === '.doc') {
    const oleHeader = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    const isOle = buffer.length >= 8 && buffer.subarray(0, 8).equals(oleHeader);
    if (!isOle) {
      return { ok: false, message: 'Invalid DOC file content.' };
    }
    return { ok: true, file: { extension: '.doc', mimeType: 'application/msword' } };
  }

  // .docx is a ZIP container (PK\x03\x04)
  const isZip =
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;
  if (!isZip) {
    return { ok: false, message: 'Invalid DOCX file content.' };
  }
  return {
    ok: true,
    file: {
      extension: '.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    },
  };
}

/**
 * Exact server-side SHA-256 hash of the uploaded CV bytes.
 * Never trust a hash sent by the frontend.
 */
export function computeSha256Hex(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function normalizeExtractedText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Lightweight pure-Node extractor for `word/document.xml` inside DOCX ZIP archives.
 */
function extractDocxXmlText(buffer: Buffer): string | null {
  let offset = 0;
  while (offset + 30 < buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
    const compressionMethod = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const fileNameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const fileNameStart = offset + 30;
    const fileName = buffer.subarray(fileNameStart, fileNameStart + fileNameLen).toString('utf8');
    const dataStart = fileNameStart + fileNameLen + extraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > buffer.length) return null;

    if (fileName === 'word/document.xml') {
      const rawData = buffer.subarray(dataStart, dataEnd);
      const xmlBuf =
        compressionMethod === 0
          ? rawData
          : compressionMethod === 8
            ? zlib.inflateRawSync(rawData)
            : null;
      if (!xmlBuf) return null;
      const xml = xmlBuf.toString('utf8');
      const stripped = xml.replace(/<[^>]+>/g, ' ');
      return stripped.trim() || null;
    }

    offset = dataEnd;
  }
  return null;
}

/**
 * Best-effort literal text extraction for uncompressed text-based PDFs.
 * Note: Scanned/image-only PDFs or compressed streams may legitimately return null.
 */
function extractBasicPdfText(buffer: Buffer): string | null {
  const latin = buffer.toString('latin1');
  const matches = latin.match(/\(([^()]{2,})\)\s*Tj/g);
  if (!matches || matches.length === 0) return null;
  const extracted = matches
    .map((m) => m.replace(/^\(|\)\s*Tj$/g, ''))
    .join(' ')
    .trim();
  return extracted.length >= 12 ? extracted : null;
}

/**
 * Computes normalized CV text SHA-256 fingerprint when text extraction succeeds.
 * Returns null when extraction is unsupported or yields insufficient text (e.g. scanned PDF).
 */
export function computeNormalizedTextFingerprint(
  buffer: Buffer,
  extension: '.pdf' | '.doc' | '.docx'
): string | null {
  try {
    let text: string | null = null;
    if (extension === '.docx') {
      text = extractDocxXmlText(buffer);
    } else if (extension === '.pdf') {
      text = extractBasicPdfText(buffer);
    }
    if (!text) return null;
    const normalized = normalizeExtractedText(text);
    if (normalized.length < 10) return null;
    return crypto.createHash('sha256').update(normalized).digest('hex');
  } catch {
    return null;
  }
}
