import { getProviderConfig } from '../../config/env.ts';

export interface SmsSendResult {
  delivered: boolean;
  code: 'SENT' | 'PROVIDER_NOT_CONFIGURED' | 'DELIVERY_FAILED';
  message: string;
}

export function isSmsProviderConfigured(): boolean {
  const cfg = getProviderConfig();
  return Boolean(cfg.smsProvider && cfg.smsApiKey && cfg.smsSenderId && cfg.smsApiUrl);
}

/**
 * SMS OTP Delivery Interface (Prepared for revised frontend-messaging architecture).
 *
 * IMPORTANT:
 * - Backend SMS provider credentials are NO LONGER assumed to be required.
 * - OTP generation, SHA-256 hashing, expiry, attempt limits, and cooldown checks
 *   MUST remain strictly enforced on the backend.
 * - Never hardcode OTP values or log OTP codes/API keys.
 */
export async function sendOtpSms(params: {
  toMobile: string;
  otpMessage: string;
}): Promise<SmsSendResult> {
  if (!isSmsProviderConfigured()) {
    return {
      delivered: false,
      code: 'PROVIDER_NOT_CONFIGURED',
      message:
        'Backend SMS OTP delivery is inactive (backend SMS provider is not required under the revised frontend-messaging plan). Configure an approved messaging service before enabling automated delivery.',
    };
  }

  // NOTE: Adapter intentionally unimplemented until official provider documentation is supplied.
  void params;
  return {
    delivered: false,
    code: 'PROVIDER_NOT_CONFIGURED',
    message:
      'Optional SMS variables are present, but no live SMS gateway adapter is wired.',
  };
}
