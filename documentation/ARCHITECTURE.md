# Architecture Overview

## Stack Decision
The existing repository uses **React + Vite + React Router 7 + Lucide React**. Rather than performing a destructive migration to Next.js, the project retains Vite because:
- Static output (`dist/`) deploys directly to **Cloudflare Pages** with zero server API route dependency.
- Fast builds and minimal JS footprint support Core Web Vitals targets (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`).
- New data, configuration, types, and service modules use **strict TypeScript** (`tsconfig.json`, `npm run typecheck`).

## No Duplicate Backend Policy
This frontend intentionally excludes:
- Custom candidate database
- Candidate authentication / login / dashboard
- Employer dashboard / admin panel
- Custom job management backend

All candidate and vacancy records belong to the **existing external CRM**.

## Key Layers
- `src/config/`: Environment-driven configuration (`siteConfig.ts`, `analytics.ts`).
- `src/types/`: Shared TypeScript domain & API interfaces (`index.ts`).
- `src/data/`: Version-controlled demo jobs (`mockJobs.ts`), structured content (`siteContent.ts`).
- `src/services/`:
  - `crm/crmClient.ts`: `createCandidate()`, `uploadResume()`, `validateResumeFile()`
  - `jobs/jobsService.ts`: `fetchJobs()`, `fetchJobBySlugOrId()`, `filterAndSortJobs()`
  - `notifications/hirerNotificationService.ts`: `submitHirerEnquiry()`
- `src/components/`: Reusable UI, layouts, forms, SEO head manager, and industry vertical layout.
- `src/pages/`: Public routes matching all required agency URLs.
- `workers/hirer-notifications/`: Scaffolded Cloudflare Worker for automatic hirer enquiry notifications.
