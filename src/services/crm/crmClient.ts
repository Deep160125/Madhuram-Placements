import {
  ALLOWED_RESUME_EXTENSIONS,
  isCrmConfigured,
  MAX_RESUME_SIZE_BYTES,
} from '../../config/siteConfig.ts';
import type {
  ApiOperationResult,
  CandidateApplicationInput,
  CrmCandidateData,
  ResumeUploadData,
} from '../../types/index.ts';

/**
 * Validates resume file format and size before handing off to the upload service.
 */
export function validateResumeFile(file: File | null): string | null {
  if (!file) return null;
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_RESUME_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return `Please upload a valid resume format (${ALLOWED_RESUME_EXTENSIONS.join(', ')}).`;
  }
  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return `Resume file size must be ${Math.round(MAX_RESUME_SIZE_BYTES / (1024 * 1024))} MB or smaller.`;
  }
  return null;
}

/**
 * Future CRM Integration: Add Candidate API
 *
 * IMPORTANT:
 * - Do NOT invent endpoint URLs, headers, auth schemes, or payload shapes.
 * - Map `input` to the official CRM contract once documentation is provided.
 * - While unconfigured (demo mode), this function strictly returns `mode: 'demo'`
 *   and never claims that candidate details were submitted to the CRM.
 */
export async function createCandidate(
  input: CandidateApplicationInput
): Promise<ApiOperationResult<CrmCandidateData>> {
  if (!input.fullName.trim() || !input.mobileNumber.trim() || !input.email.trim()) {
    return {
      ok: false,
      mode: isCrmConfigured() ? 'live' : 'demo',
      code: 'VALIDATION_ERROR',
      message: 'Please fill in Full Name, Mobile Number, and Email Address.',
    };
  }

  if (!input.consentAccepted) {
    return {
      ok: false,
      mode: isCrmConfigured() ? 'live' : 'demo',
      code: 'VALIDATION_ERROR',
      message: 'Please confirm your consent before continuing.',
    };
  }

  if (!isCrmConfigured()) {
    // Brief simulated delay to demonstrate loading state cleanly in UI
    await new Promise((resolve) => setTimeout(resolve, 450));
    return {
      ok: true,
      mode: 'demo',
      code: 'DEMO_MODE',
      message:
        'Demo preview only: your application was validated locally in this browser. It has NOT been submitted to the CRM yet because the Add Candidate API is awaiting integration.',
      data: {},
    };
  }

  // Live integration placeholder — awaiting official CRM API documentation
  return {
    ok: false,
    mode: 'live',
    code: 'NOT_CONFIGURED',
    message:
      'CRM API base URL is set, but the Add Candidate endpoint contract has not been wired yet. See documentation/CRM_INTEGRATION.md.',
  };
}

/**
 * Future CRM Integration: Resume Upload API
 *
 * IMPORTANT:
 * - Endpoint URL, multipart field name, auth token handling, and response format
 *   must be supplied by the CRM API documentation before enabling live uploads.
 * - `onProgress` is invoked only with simulated progress ticks in demo mode.
 */
export async function uploadResume(
  file: File,
  onProgress?: (percent: number) => void
): Promise<ApiOperationResult<ResumeUploadData>> {
  const validationError = validateResumeFile(file);
  if (validationError) {
    return {
      ok: false,
      mode: isCrmConfigured() ? 'live' : 'demo',
      code: 'VALIDATION_ERROR',
      message: validationError,
    };
  }

  if (!isCrmConfigured()) {
    // Simulated client-side progress feedback only — no network upload occurs
    if (onProgress) {
      for (const pct of [25, 60, 100]) {
        await new Promise((resolve) => setTimeout(resolve, 140));
        onProgress(pct);
      }
    }
    return {
      ok: true,
      mode: 'demo',
      code: 'DEMO_MODE',
      message:
        'Demo preview only: your resume file passed format and size checks locally. It was NOT uploaded to the CRM.',
      data: {
        fileName: file.name,
        fileSizeBytes: file.size,
      },
    };
  }

  // Live integration placeholder — awaiting official CRM Resume Upload API contract
  return {
    ok: false,
    mode: 'live',
    code: 'NOT_CONFIGURED',
    message:
      'CRM API base URL is set, but the Resume Upload endpoint contract has not been wired yet. See documentation/CRM_INTEGRATION.md.',
  };
}
