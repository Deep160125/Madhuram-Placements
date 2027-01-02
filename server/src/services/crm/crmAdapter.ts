import { getCrmConfig, type CrmEnvConfig } from '../../config/env.ts';

/**
 * Backend-Only CRM Integration Adapter
 * Confirmed CRM host: http://129.121.134.35:5000 (configured via CRM_API_BASE_URL in server/.env)
 *
 * CONFIRMED URLS (request/response schemas & HTTP methods pending full docs):
 *   - Jobs API:    http://129.121.134.35:5000/api/jobs?
 *   - Options API: http://129.121.134.35:5000/api/options
 *
 * PARTIAL AUTH INFO (endpoint URL unconfirmed; DO NOT use guest Admin in production):
 *   - Guest login body example: { "role": "Admin" } -> response contains JWT in `token`
 *
 * SUPPORTED OPERATIONS ONLY:
 *   A. CRM Authentication (`authenticateWithCrm`)
 *   B. Fetch Current Job Vacancies (`fetchJobsFromCrm`)
 *   C. Fetch Options / Reference Data (`fetchOptionsFromCrm`)
 *   D. Add a New Candidate (`submitCandidateToCrm`)
 *   E. Upload Candidate Resume (`uploadResumeToCrm`) — if separate
 *
 * DO NOT ADD: candidate search, recruitment status, interview status, joining status, or probation APIs.
 * DO NOT HARDCODE: guest JWTs, credentials, or speculative payloads.
 * NEVER LOG: JWTs, passwords, cookies, or candidate personal data.
 */

export interface CrmAuthResult {
  ok: boolean;
  code: 'OK' | 'CRM_NOT_CONFIGURED' | 'CRM_AUTH_FAILED' | 'CRM_TIMEOUT';
  message: string;
}

export interface CrmJobDto {
  jobId: string;
  title: string;
  company?: string;
  location?: string;
  description?: string;
  requiredSkills?: string[];
  experience?: string;
  qualifications?: string;
  employmentType?: string;
  raw?: Record<string, unknown>;
}

export interface CrmJobsResult {
  ok: boolean;
  code: 'OK' | 'CRM_NOT_CONFIGURED' | 'CRM_ERROR' | 'CRM_TIMEOUT';
  message: string;
  jobs: CrmJobDto[];
}

export interface CrmCandidateSubmissionInput {
  idempotencyKey: string;
  fullName: string;
  email: string;
  mobile: string;
  fileName: string;
  mimeType: string;
  fileBuffer: Buffer;
}

export interface CrmCandidateSubmissionResult {
  outcome: 'succeeded' | 'failed' | 'reconciliation_required' | 'not_configured';
  crmCandidateId?: string;
  httpStatus?: number;
  message: string;
}

export interface CrmOptionsResult {
  ok: boolean;
  code: 'OK' | 'CRM_NOT_CONFIGURED' | 'CRM_ERROR' | 'CRM_TIMEOUT';
  message: string;
  options: Record<string, unknown> | unknown[] | null;
}

export interface CrmResumeUploadResult {
  ok: boolean;
  code: 'OK' | 'CRM_NOT_CONFIGURED' | 'CRM_ERROR' | 'CRM_TIMEOUT';
  message: string;
}

type FetchFn = typeof fetch;

// In-memory token holder (never exposed to React, never written to disk or logs)
let cachedToken: { token: string; expiresAtMs: number | null } | null = null;

export function clearCachedCrmToken(): void {
  cachedToken = null;
}

function buildUrl(baseUrl: string, endpoint: string): string {
  return `${baseUrl.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;
}

/**
 * Operation A: CRM Authentication (awaiting official API documentation).
 * Does NOT invent request payloads, auth header names, or token response fields.
 */
export async function authenticateWithCrm(
  options: { config?: CrmEnvConfig } = {}
): Promise<CrmAuthResult> {
  const cfg = options.config ?? getCrmConfig();
  if (!cfg.baseUrl || !cfg.loginEndpoint || !cfg.username || !cfg.password) {
    return {
      ok: false,
      code: 'CRM_NOT_CONFIGURED',
      message:
        'CRM authentication is not configured. Provide CRM_API_BASE_URL, CRM_LOGIN_ENDPOINT, CRM_API_USERNAME, CRM_API_PASSWORD, and official auth contract documentation.',
    };
  }

  // Intentionally not making speculative calls until login payload & token response schema are documented.
  void cachedToken;
  return {
    ok: false,
    code: 'CRM_NOT_CONFIGURED',
    message:
      'CRM credentials are set, but the login request/response contract has not been wired yet.',
  };
}

/**
 * Operation B: Fetch current job vacancies from the CRM.
 * Preserves existing timeout and safe error handling without exposing credentials.
 */
export async function fetchJobsFromCrm(
  options: { config?: CrmEnvConfig; fetchImpl?: FetchFn } = {}
): Promise<CrmJobsResult> {
  const cfg = options.config ?? getCrmConfig();
  const doFetch = options.fetchImpl ?? fetch;

  if (!cfg.baseUrl || !cfg.jobsEndpoint) {
    return {
      ok: false,
      code: 'CRM_NOT_CONFIGURED',
      message:
        'CRM Job Vacancies API is not configured yet. Provide CRM_API_BASE_URL and CRM_JOBS_ENDPOINT once official documentation is available.',
      jobs: [],
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);

  try {
    const headers: Record<string, string> = {};
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;

    const res = await doFetch(buildUrl(cfg.baseUrl, cfg.jobsEndpoint), {
      method: 'GET',
      headers,
      signal: controller.signal,
    });

    if (res.status === 401 || res.status === 403) {
      clearCachedCrmToken();
      return {
        ok: false,
        code: 'CRM_ERROR',
        message: `CRM Job Vacancies API rejected authentication (HTTP ${res.status}).`,
        jobs: [],
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        code: 'CRM_ERROR',
        message: `CRM Job Vacancies API returned HTTP ${res.status}.`,
        jobs: [],
      };
    }

    const body = (await res.json()) as unknown;
    const rawList = Array.isArray(body)
      ? body
      : body && typeof body === 'object' && Array.isArray((body as { jobs?: unknown[] }).jobs)
        ? (body as { jobs: unknown[] }).jobs
        : [];

    const jobs: CrmJobDto[] = rawList
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        jobId: String(item.jobId ?? item.id ?? ''),
        title: String(item.title ?? ''),
        company: item.company ? String(item.company) : undefined,
        location: item.location ? String(item.location) : undefined,
        description: item.description ? String(item.description) : undefined,
        requiredSkills: Array.isArray(item.requiredSkills)
          ? item.requiredSkills.map(String)
          : undefined,
        experience: item.experience ? String(item.experience) : undefined,
        qualifications: item.qualifications ? String(item.qualifications) : undefined,
        employmentType: item.employmentType ? String(item.employmentType) : undefined,
      }))
      .filter((j) => Boolean(j.jobId && j.title));

    return { ok: true, code: 'OK', message: 'Loaded jobs from CRM.', jobs };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        code: 'CRM_TIMEOUT',
        message: 'CRM Job Vacancies API request timed out.',
        jobs: [],
      };
    }
    return {
      ok: false,
      code: 'CRM_ERROR',
      message: 'Failed to connect to CRM Job Vacancies API.',
      jobs: [],
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Operation C: Fetch options / reference data from the confirmed CRM Options API URL
 * (`http://129.121.134.35:5000/api/options`).
 * Waits for confirmed HTTP method, auth header format, and response schema before live use.
 */
export async function fetchOptionsFromCrm(
  options: { config?: CrmEnvConfig } = {}
): Promise<CrmOptionsResult> {
  const cfg = options.config ?? getCrmConfig();
  if (!cfg.baseUrl || !cfg.optionsEndpoint) {
    return {
      ok: false,
      code: 'CRM_NOT_CONFIGURED',
      message:
        'CRM Options API is not configured yet. Provide CRM_API_BASE_URL and CRM_OPTIONS_ENDPOINT once HTTP method and response schema are confirmed.',
      options: null,
    };
  }

  return {
    ok: false,
    code: 'CRM_NOT_CONFIGURED',
    message:
      'CRM Options API URL is set, but live fetching awaits confirmed HTTP method, authentication header, and response schema.',
    options: null,
  };
}

/**
 * Operation D: Add a new candidate (strictly after manual admin verification).
 *
 * SAFETY:
 * - On timeout/abort, HTTP 5xx, or network uncertainty, returns `outcome: 'reconciliation_required'`
 *   so callers NEVER blindly retry and never risk creating duplicate CRM candidates.
 * - Never logs CV bytes, credentials, tokens, or candidate personal data.
 */
export async function submitCandidateToCrm(
  input: CrmCandidateSubmissionInput,
  options: { config?: CrmEnvConfig; fetchImpl?: FetchFn } = {}
): Promise<CrmCandidateSubmissionResult> {
  const cfg = options.config ?? getCrmConfig();
  const doFetch = options.fetchImpl ?? fetch;

  if (!cfg.baseUrl || !cfg.addCandidateEndpoint) {
    return {
      outcome: 'not_configured',
      message:
        'CRM Add Candidate API is not configured. Provide CRM_API_BASE_URL and CRM_ADD_CANDIDATE_ENDPOINT after reviewing official CRM documentation.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);

  try {
    const formData = new FormData();
    formData.append('name', input.fullName);
    formData.append('email', input.email);
    formData.append('mobile', input.mobile);
    formData.append(
      'resume',
      new Blob([new Uint8Array(input.fileBuffer)], { type: input.mimeType }),
      input.fileName
    );

    const headers: Record<string, string> = {
      'Idempotency-Key': input.idempotencyKey,
    };
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;

    const res = await doFetch(buildUrl(cfg.baseUrl, cfg.addCandidateEndpoint), {
      method: 'POST',
      headers,
      body: formData,
      signal: controller.signal,
    });

    if (res.status === 401 || res.status === 403) {
      clearCachedCrmToken();
      return {
        outcome: 'failed',
        httpStatus: res.status,
        message: `CRM Add Candidate API rejected authentication (HTTP ${res.status}).`,
      };
    }

    if (res.status >= 500) {
      return {
        outcome: 'reconciliation_required',
        httpStatus: res.status,
        message: `CRM returned HTTP ${res.status}. Outcome uncertain — manual reconciliation required before retrying.`,
      };
    }

    if (!res.ok) {
      return {
        outcome: 'failed',
        httpStatus: res.status,
        message: `CRM Add Candidate API rejected the submission with HTTP ${res.status}.`,
      };
    }

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const candidateId = data.crmCandidateId ?? data.candidateId ?? data.id;
    if (!candidateId) {
      return {
        outcome: 'reconciliation_required',
        httpStatus: res.status,
        message:
          'CRM responded with success status but no Candidate ID field was recognised. Manual reconciliation required.',
      };
    }

    return {
      outcome: 'succeeded',
      httpStatus: res.status,
      crmCandidateId: String(candidateId),
      message: 'Candidate submitted to CRM and linked successfully.',
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        outcome: 'reconciliation_required',
        message:
          'CRM submission timed out. Do NOT retry blindly — marked as requiring manual reconciliation.',
      };
    }
    return {
      outcome: 'reconciliation_required',
      message:
        'Network error during CRM submission; outcome is uncertain. Marked for manual reconciliation.',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Operation D: Upload candidate resume (placeholder if CRM uses a separate endpoint).
 * Does NOT invent endpoint paths or multipart field names.
 */
export async function uploadResumeToCrm(
  _params: {
    crmCandidateId: string;
    fileName: string;
    mimeType: string;
    fileBuffer: Buffer;
  },
  options: { config?: CrmEnvConfig } = {}
): Promise<CrmResumeUploadResult> {
  const cfg = options.config ?? getCrmConfig();
  if (!cfg.baseUrl || !cfg.resumeUploadEndpoint) {
    return {
      ok: false,
      code: 'CRM_NOT_CONFIGURED',
      message:
        'Separate CRM Resume Upload API is not configured. Provide CRM_RESUME_UPLOAD_ENDPOINT and multipart contract documentation if applicable.',
    };
  }

  return {
    ok: false,
    code: 'CRM_NOT_CONFIGURED',
    message:
      'CRM resume upload endpoint is configured, but the documented multipart field contract has not been wired yet.',
  };
}
