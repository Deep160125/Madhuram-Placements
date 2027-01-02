import { isHirerWorkerConfigured, siteConfig } from '../../config/siteConfig.ts';
import type { ApiOperationResult, HirerEnquiryInput } from '../../types/index.ts';

/**
 * Future Notification Architecture:
 * Hirer Enquiry Form -> Cloudflare Worker -> Email Provider + WhatsApp Business Cloud API
 *
 * IMPORTANT:
 * - Never store Email or WhatsApp Business API secrets in frontend code.
 * - While `VITE_HIRER_WORKER_URL` is not configured, this runs strictly in demo mode
 *   and NEVER claims that email or automatic WhatsApp notifications were sent.
 */
export async function submitHirerEnquiry(
  input: HirerEnquiryInput
): Promise<ApiOperationResult> {
  if (
    !input.companyName.trim() ||
    !input.contactPerson.trim() ||
    !input.mobileNumber.trim() ||
    !input.businessEmail.trim() ||
    !input.hiringRequirements.trim()
  ) {
    return {
      ok: false,
      mode: isHirerWorkerConfigured() ? 'live' : 'demo',
      code: 'VALIDATION_ERROR',
      message: 'Please complete all required fields before submitting your hiring enquiry.',
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.businessEmail.trim())) {
    return {
      ok: false,
      mode: isHirerWorkerConfigured() ? 'live' : 'demo',
      code: 'VALIDATION_ERROR',
      message: 'Please enter a valid business email address.',
    };
  }

  if (!isHirerWorkerConfigured()) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return {
      ok: true,
      mode: 'demo',
      code: 'DEMO_MODE',
      message:
        'Demo preview only: your enquiry passed validation locally. No email or automatic WhatsApp notification has been sent because the Cloudflare Worker URL is not configured yet.',
    };
  }

  // Scaffolded call to the future Cloudflare Worker endpoint (no secret keys exposed here)
  try {
    const response = await fetch(siteConfig.integrations.hirerWorkerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      return {
        ok: false,
        mode: 'live',
        code: 'NETWORK_ERROR',
        message: 'Could not reach the enquiry notification service. Please try again or use direct contact.',
      };
    }

    return {
      ok: true,
      mode: 'live',
      message: 'Thank you. Your hiring enquiry has been forwarded to our notification service.',
    };
  } catch {
    return {
      ok: false,
      mode: 'live',
      code: 'NETWORK_ERROR',
      message: 'Network error while submitting your enquiry. Please try again or use direct contact options below.',
    };
  }
}
