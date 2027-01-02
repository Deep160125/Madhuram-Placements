# Madhuram Jobs — Recruitment Agency Website

A responsive, SEO-ready multi-page Indian recruitment agency website built with **React + Vite + React Router 7 + TypeScript (services/types/data)**, showcasing multi-industry recruitment with deep specialisation in **BFSI (Banking, Financial Services and Insurance)** — established in **2015**.

> **Architecture Note:** Candidate records and job vacancies belong to an existing external CRM. No custom candidate database, login, dashboard, or admin panel is included.

## Routes Implemented

- `/` — Homepage (Hero, 3-field search, dual gateway, qualitative trust pillars, about, 5 services, 16 industries with BFSI focus, BFSI specialisation band, 5-step process, 8 demo jobs, employer CTA, insights preview, sample testimonials)
- `/about-us` — Company overview, Vision, Mission, philosophy, BFSI focus, employer/candidate value, 5-step process
- `/services` — Permanent Recruitment, Bulk Hiring, Executive Search, Contract Staffing, Recruitment Consulting
- `/industries` — All 16 industries with BFSI prominence
- `/industries/bfsi` — BFSI recruitment specialisation page
- `/industries/banking` — Banking recruitment vertical page
- `/industries/insurance` — Insurance recruitment vertical page
- `/hire-talent` — Employer hub, Hirer Enquiry Form (Cloudflare Worker abstraction), direct Call / Email / manual WhatsApp click-to-chat options
- `/jobs` — Searchable job board with 10 combined filters, sorting, Load More, empty/loading/error states
- `/jobs/:slug` — Dedicated job detail page (with gated `JobPosting` JSON-LD disabled for demo listings)
- `/apply/:jobId` — Direct candidate application page (no account required, PDF/DOC/DOCX & 5 MB validation, consent checkbox, CRM abstraction)
- `/insights` — Sample BFSI/Banking/Insurance/Fintech editorial articles (`Article` schema)
- `/faqs` — Categorised FAQs (5 categories)
- `/contact-us` — Configurable contact placeholders, enquiry form, WhatsApp option, Google Maps placeholder
- `/privacy-policy` & `/terms-and-conditions` — Pre-launch compliance placeholders
- Backwards-compatible redirects: `/about` → `/about-us`, `/employers` → `/hire-talent`, `/contact` → `/contact-us`, `/privacy` → `/privacy-policy`, `/candidates` → `/jobs`

## Local Development

```powershell
npm install
npm run dev
```

## Type Checking & Production Build

```powershell
npm run typecheck
npm run build
npm run preview
```

## Documentation

- [documentation/ARCHITECTURE.md](documentation/ARCHITECTURE.md) — Stack decision & layered architecture
- [documentation/CRM_INTEGRATION.md](documentation/CRM_INTEGRATION.md) — Wiring `fetchJobs()`, `createCandidate()`, and `uploadResume()`
- [documentation/DEPLOYMENT.md](documentation/DEPLOYMENT.md) — Cloudflare Pages deployment & env vars
- [workers/hirer-notifications/README.md](workers/hirer-notifications/README.md) — Cloudflare Worker scaffold for Email + WhatsApp Business Cloud API
