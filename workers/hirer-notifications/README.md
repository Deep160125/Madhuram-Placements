# Hirer Notifications Worker (Scaffold)

Lightweight Cloudflare Worker designed to receive validated employer enquiries from the `/hire-talent` form and fan out notifications to:

1. **Email Provider** (e.g., Resend, Postmark, or SES)
2. **WhatsApp Business Cloud API** (automatic template message — distinct from click-to-chat links)

## Setup when ready to deploy

1. Install Wrangler CLI (`npm install -g wrangler` or local dev dependency).
2. Configure `ALLOWED_ORIGIN` in `wrangler.toml` to your production Cloudflare Pages domain.
3. Add secrets securely (never commit them):
   - `wrangler secret put EMAIL_API_KEY`
   - `wrangler secret put NOTIFICATION_EMAIL_TO`
   - `wrangler secret put WHATSAPP_ACCESS_TOKEN`
   - `wrangler secret put WHATSAPP_PHONE_NUMBER_ID`
   - `wrangler secret put WHATSAPP_RECIPIENT_NUMBER`
4. Implement the verified provider `fetch()` calls inside `src/index.ts`.
5. Deploy with `wrangler deploy`, then set `VITE_HIRER_WORKER_URL` in Cloudflare Pages environment variables.
