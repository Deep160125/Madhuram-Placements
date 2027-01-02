import { getProviderConfig } from '../../config/env.ts';

export interface EmailSendResult {
  delivered: boolean;
  code: 'SENT' | 'PROVIDER_NOT_CONFIGURED' | 'DELIVERY_FAILED';
  message: string;
}

export function isEmailProviderConfigured(): boolean {
  const cfg = getProviderConfig();
  return Boolean(cfg.smtpHost && cfg.smtpPort && cfg.smtpUser && cfg.smtpPass && cfg.smtpFrom);
}

/**
 * Email Delivery Interface (Prepared for revised frontend-messaging architecture).
 *
 * IMPORTANT:
 * - Backend SMTP credentials are NO LONGER assumed to be required.
 * - Server-side generation, SHA-256 hashing, expiry, and single-use validation of
 *   email verification and password reset tokens MUST remain authoritative in the backend.
 * - Do NOT trust a frontend delivery callback as proof of email verification.
 * - Never log verification/reset links, tokens, or secrets.
 */
export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  textBody: string;
  htmlBody?: string;
}): Promise<EmailSendResult> {
  if (!isEmailProviderConfigured()) {
    return {
      delivered: false,
      code: 'PROVIDER_NOT_CONFIGURED',
      message:
        'Backend email delivery is inactive (SMTP is not required under the revised frontend-messaging plan). Configure an approved email service integration before enabling automated delivery.',
    };
  }

  // NOTE: Adapter intentionally unimplemented until official provider documentation is supplied.
  void params;
  return {
    delivered: false,
    code: 'PROVIDER_NOT_CONFIGURED',
    message:
      'Optional SMTP variables are present, but no live email transport adapter is wired.',
  };
}
