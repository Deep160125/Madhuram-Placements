# Phased Implementation Roadmap & Architectural Risks

## Phase 1 (Completed — Foundation)
- Inspected existing React + Vite frontend (`src/`), env config, and assets.
- Created isolated `server/` package with strict TypeScript, centralized env validator (`server/src/config/env.ts`), and reusable Mongoose connection manager (`server/src/db/mongo.ts`).
- Defined all 13 Mongoose schemas with relationships, unique constraints, indexes, SHA-256 CV duplicate prevention, self-referral guard, and no fake recruitment-stage statuses.
- Documented database architecture, CRM boundaries, and backend env variables.

## Phase 2 — Backend API Core, Authentication & RBAC
- Set up Express/Fastify HTTP server inside `server/` with CORS, Helmet, rate limiting, and structured error handling.
- Implement JWT authentication, password hashing (Argon2/bcrypt), dual Candidate+Referrer registration (referrer requires NO CV).
- Build backend RBAC middleware enforcing permissions for all 6 roles.
- Add admin user & role management endpoints with audit logging.

## Phase 3 — Private CV Storage, Candidate Identity & Duplicate Prevention
- Integrate private object storage (e.g. Cloudflare R2 / S3 — never public URLs) for CV uploads.
- Compute server-side SHA-256 `cvFingerprint` on uploaded resumes.
- Build candidate profile, resume upload, and job application endpoints enforcing the unique `{ candidateIdentityId, jobVacancyId, cvFingerprint }` check ("Already Applied" for same CV + same job).
- Build Admin duplicate verification UI/API (`candidateverifications`) and manual `crmCandidateId` linking **before** triggering Add Candidate API.

## Phase 4 — Referral System
- Generate unique referral codes and referral links per user.
- Enforce immutable attribution lock and backend self-referral prevention.
- Expose referrer summary endpoints inside the Candidate/Referrer portal.

## Phase 5 — HR Probation & Reward Management
- Build HR Portal APIs & UI for employment records, joining details, configurable probation duration, extensions history, and manual HR confirmation of completion.
- Build Reward Catalog and manual Reward approval/disbursement workflows triggered ONLY after probation completion confirmation + admin approval.

## Phase 6 — Backend CRM Proxy & Notifications
- Wire backend-only CRM adapters for **Job Vacancies API** and **Add Candidate API** once official API documentation is provided.
- Connect outbound email/WhatsApp Business notifications safely on the backend or Cloudflare Worker.

## Phase 7 — Frontend Portals Integration, Security Hardening & QA
- Connect Candidate Portal, Admin Portal, and HR Portal UI routes to real backend APIs.
- Run end-to-end tests (RBAC enforcement, duplicate CV blocking, self-referral rejection, probation/reward gating, security headers, no secret leaks) and deploy frontend (Cloudflare Pages) + backend (Node host).

## Architectural Risks to Monitor
1. **Static Frontend vs Backend Hosting**: Existing React + Vite frontend deploys to Cloudflare Pages; the Mongoose Node.js backend must run on a persistent Node runtime (or serverless host with MongoDB pooling), NOT inside Cloudflare Pages static hosting.
2. **Duplicate Candidate Identity Across Channels**: Because the CRM provides no candidate search API, fuzzy matching (email/phone normalization + CV hash) can flag duplicates internally, while final CRM reconciliation relies on authorized admin verification.
3. **Private CV Access Control**: CVs contain sensitive PII and must use short-lived signed URLs served only after backend RBAC authorization.
4. **No Automated Recruitment Status Sync**: Keep candidate-facing UX strictly truthful — show submission confirmation and "Already Applied" detection, never fabricated stage timelines.
5. **Production Indexes**: `autoIndex` is disabled in production (`NODE_ENV=production`); run explicit index creation/migrations during deployment.
