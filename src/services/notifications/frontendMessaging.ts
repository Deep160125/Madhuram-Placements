/**
 * Frontend Email & Messaging Integration Scaffold.
 *
 * SECURITY RULES:
 * - NEVER place private API keys, SMTP passwords, SMS gateway secrets, or admin tokens in VITE_* env vars.
 * - Only browser-safe public identifiers may be used in React if the chosen provider officially supports client-side calls.
 * - Server-side verification (email tokens, password reset tokens, mobile OTPs) remains strictly authoritative in the Node.js backend.
 * - Do NOT implement a speculative third-party SDK until official documentation and credentials are provided.
 */
export interface FrontendMessagingResult {
  sent: boolean;
  code: 'MESSAGING_NOT_CONFIGURED';
  message: string;
}

export async function dispatchFrontendNotificationPlaceholder(
  _kind: 'email_verification' | 'password_reset' | 'mobile_otp' | 'contact_enquiry'
): Promise<FrontendMessagingResult> {
  return {
    sent: false,
    code: 'MESSAGING_NOT_CONFIGURED',
    message:
      'External frontend email/messaging service is not yet configured. Supply official provider documentation before wiring this adapter.',
  };
}
