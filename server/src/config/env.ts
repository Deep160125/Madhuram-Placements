import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root project .env first as fallback, then load server/.env with override so
// backend-specific values in server/.env always take precedence.
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

export interface DatabaseEnvConfig {
  mongodbUri: string;
  mongodbDatabase: string;
}

export interface AuthEnvConfig {
  jwtSecret: string;
  accessTokenTtl: string;
  refreshTokenTtlDays: number;
  frontendOrigin: string;
  cookieSecure: boolean;
  cookieSameSite: 'lax' | 'strict' | 'none';
}

export interface ProviderEnvConfig {
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpFrom?: string;
  smsProvider?: string;
  smsApiKey?: string;
  smsSenderId?: string;
  smsApiUrl?: string;
}

const getTrimmed = (key: string): string => (process.env[key] ?? '').trim();

/**
 * Throws an actionable error listing missing environment variable NAMES only.
 * Never prints secret values or connection strings.
 */
export function requireEnvKeys(keys: string[]): void {
  const missing = keys.filter((key) => !getTrimmed(key));
  if (missing.length > 0) {
    throw new Error(
      `Missing required backend environment variable(s): ${missing.join(', ')}. ` +
        `Copy .env.example to .env and configure these values locally before starting.`
    );
  }
}

export function getDatabaseConfig(): DatabaseEnvConfig {
  requireEnvKeys(['MONGODB_URI', 'MONGODB_DATABASE']);
  return {
    mongodbUri: getTrimmed('MONGODB_URI'),
    mongodbDatabase: getTrimmed('MONGODB_DATABASE'),
  };
}

export function getAuthConfig(): AuthEnvConfig {
  requireEnvKeys(['JWT_SECRET']);
  const secret = getTrimmed('JWT_SECRET');
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long for secure signing.');
  }
  const sameSiteRaw = getTrimmed('COOKIE_SAME_SITE').toLowerCase();
  const cookieSameSite: 'lax' | 'strict' | 'none' =
    sameSiteRaw === 'strict' || sameSiteRaw === 'none' ? sameSiteRaw : 'lax';
  const isProd = process.env.NODE_ENV === 'production';
  const cookieSecureEnv = getTrimmed('COOKIE_SECURE').toLowerCase();
  const cookieSecure = cookieSecureEnv ? cookieSecureEnv === 'true' : isProd;

  return {
    jwtSecret: secret,
    accessTokenTtl: getTrimmed('JWT_ACCESS_TTL') || '15m',
    refreshTokenTtlDays: Math.max(1, Number(getTrimmed('REFRESH_TOKEN_TTL_DAYS')) || 7),
    frontendOrigin: getTrimmed('FRONTEND_ORIGIN') || 'http://localhost:5173',
    cookieSecure,
    cookieSameSite,
  };
}

export function getProviderConfig(): ProviderEnvConfig {
  const smtpPortRaw = Number(getTrimmed('SMTP_PORT'));
  return {
    smtpHost: getTrimmed('SMTP_HOST') || undefined,
    smtpPort: Number.isFinite(smtpPortRaw) && smtpPortRaw > 0 ? smtpPortRaw : undefined,
    smtpUser: getTrimmed('SMTP_USER') || undefined,
    smtpPass: getTrimmed('SMTP_PASS') || undefined,
    smtpFrom: getTrimmed('SMTP_FROM') || undefined,
    smsProvider: getTrimmed('SMS_PROVIDER') || undefined,
    smsApiKey: getTrimmed('SMS_API_KEY') || undefined,
    smsSenderId: getTrimmed('SMS_SENDER_ID') || undefined,
    smsApiUrl: getTrimmed('SMS_API_URL') || undefined,
  };
}

export interface CrmEnvConfig {
  baseUrl?: string;
  apiKey?: string;
  loginEndpoint?: string;
  jobsEndpoint?: string;
  optionsEndpoint?: string;
  addCandidateEndpoint?: string;
  resumeUploadEndpoint?: string;
  username?: string;
  password?: string;
  timeoutMs: number;
}

export interface StorageEnvConfig {
  privateCvDir: string;
  maxCvBytes: number;
}

export function getCrmConfig(): CrmEnvConfig {
  const timeoutRaw = Number(getTrimmed('CRM_TIMEOUT_MS'));
  return {
    baseUrl: getTrimmed('CRM_API_BASE_URL') || undefined,
    apiKey: getTrimmed('CRM_API_KEY') || undefined,
    loginEndpoint: getTrimmed('CRM_LOGIN_ENDPOINT') || undefined,
    jobsEndpoint: getTrimmed('CRM_JOBS_ENDPOINT') || undefined,
    optionsEndpoint: getTrimmed('CRM_OPTIONS_ENDPOINT') || undefined,
    addCandidateEndpoint: getTrimmed('CRM_ADD_CANDIDATE_ENDPOINT') || undefined,
    resumeUploadEndpoint: getTrimmed('CRM_RESUME_UPLOAD_ENDPOINT') || undefined,
    username: getTrimmed('CRM_API_USERNAME') || undefined,
    password: getTrimmed('CRM_API_PASSWORD') || undefined,
    timeoutMs: Number.isFinite(timeoutRaw) && timeoutRaw >= 1000 ? timeoutRaw : 10000,
  };
}

export function getStorageConfig(): StorageEnvConfig {
  const maxMbRaw = Number(getTrimmed('MAX_CV_FILE_SIZE_MB'));
  const maxMb = Number.isFinite(maxMbRaw) && maxMbRaw > 0 && maxMbRaw <= 20 ? maxMbRaw : 5;
  const configuredDir = getTrimmed('PRIVATE_CV_STORAGE_DIR');
  return {
    privateCvDir: configuredDir
      ? path.resolve(configuredDir)
      : path.resolve(__dirname, '../../.private_uploads'),
    maxCvBytes: Math.round(maxMb * 1024 * 1024),
  };
}

export function getServerPort(): number {
  const raw = Number(getTrimmed('PORT'));
  return Number.isFinite(raw) && raw > 0 ? raw : 4000;
}

export function getOptionalBackendConfig() {
  return {
    mongodbUri: getTrimmed('MONGODB_URI') || undefined,
    mongodbDatabase: getTrimmed('MONGODB_DATABASE') || undefined,
    jwtSecretConfigured: Boolean(getTrimmed('JWT_SECRET')),
    crmApiBaseUrl: getTrimmed('CRM_API_BASE_URL') || undefined,
    crmApiKeyConfigured: Boolean(getTrimmed('CRM_API_KEY')),
  };
}
