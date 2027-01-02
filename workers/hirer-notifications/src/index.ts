/**
 * Cloudflare Worker Scaffold — Automatic Hirer Enquiry Notifications
 *
 * Architecture:
 *   Hirer Enquiry Form (Cloudflare Pages static frontend)
 *          |
 *          v
 *   Cloudflare Worker (this service)
 *          |
 *          +--> Email Provider (e.g. Resend / Postmark / Mailchannels / SES)
 *          |
 *          +--> WhatsApp Business Cloud API
 *
 * SECURITY:
 * - Never store API keys or access tokens in frontend code or git.
 * - Configure secrets using `wrangler secret put <NAME>`.
 * - This scaffold validates incoming requests and documents integration hooks
 *   without inventing credentials or sending fake notifications.
 */

export interface Env {
  ALLOWED_ORIGIN?: string;
  EMAIL_API_KEY?: string;
  NOTIFICATION_EMAIL_TO?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_RECIPIENT_NUMBER?: string;
}

interface HirerEnquiryPayload {
  companyName: string;
  contactPerson: string;
  mobileNumber: string;
  businessEmail: string;
  hiringRequirements: string;
  sourcePage?: string;
}

const buildCorsHeaders = (origin: string) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
});

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    const cors = buildCorsHeaders(allowedOrigin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), {
        status: 405,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    let payload: Partial<HirerEnquiryPayload>;
    try {
      payload = await request.json();
    } catch {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const required: Array<keyof HirerEnquiryPayload> = [
      'companyName',
      'contactPerson',
      'mobileNumber',
      'businessEmail',
      'hiringRequirements',
    ];
    const missing = required.filter((field) => !String(payload[field] ?? '').trim());
    if (missing.length > 0) {
      return new Response(
        JSON.stringify({ ok: false, error: `Missing required fields: ${missing.join(', ')}` }),
        { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } }
      );
    }

    // TODO: Wire verified Email Provider API call here using env.EMAIL_API_KEY
    // TODO: Wire verified WhatsApp Business Cloud API call here using env.WHATSAPP_ACCESS_TOKEN

    return new Response(
      JSON.stringify({
        ok: false,
        code: 'PROVIDERS_NOT_CONFIGURED',
        message:
          'Worker scaffold received and validated the payload, but Email and WhatsApp Business Cloud API providers are not yet wired.',
      }),
      { status: 501, headers: { ...cors, 'Content-Type': 'application/json' } }
    );
  },
};
