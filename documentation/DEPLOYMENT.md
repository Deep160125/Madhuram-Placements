# Deployment Guide (Cloudflare Pages + GitHub)

## Build Settings for Cloudflare Pages
- **Framework preset**: Vite
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **SPA Fallback**: `public/_redirects` (`/* /index.html 200`) is already included so deep routes like `/industries/bfsi` or `/jobs/:slug` resolve properly on refresh.

## Environment Variables (Frontend — Non-Secret Only)
See `.env.example`:
- `VITE_OWNER_WHATSAPP` — Optional click-to-chat WhatsApp number (digits only)
- `VITE_SITE_URL` — Production canonical URL (e.g. `https://yourdomain.com`)
- `VITE_CONTACT_PHONE` — Display phone number (optional placeholder if blank)
- `VITE_CONTACT_EMAIL` — Display business email (optional placeholder if blank)
- `VITE_OFFICE_ADDRESS` — Verified office address
- `VITE_CRM_API_BASE_URL` — CRM API base URL (only if public/CORS-safe; use proxy for private keys)
- `VITE_HIRER_WORKER_URL` — Deployed Cloudflare Worker URL for `/hire-talent`
- `VITE_GA_MEASUREMENT_ID` — Optional Google Analytics 4 ID
- `VITE_GSC_VERIFICATION` — Optional Google Search Console verification token

## Before Going Live Checklist
1. Replace `https://example.com` inside `public/robots.txt` and `public/sitemap.xml` with the production domain.
2. Replace demo vacancies, sample articles, and clearly labelled sample testimonials with verified content.
3. Have `/privacy-policy` and `/terms-and-conditions` legally reviewed.
4. Wire Google Maps embed iframe on `/contact-us` after confirming exact office coordinates.
5. Deploy `workers/hirer-notifications` and set `VITE_HIRER_WORKER_URL`.
