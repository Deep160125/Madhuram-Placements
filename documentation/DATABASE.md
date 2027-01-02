# MongoDB Foundation & Data Architecture (Phase 1)

This document describes the isolated Node.js + **Mongoose** database foundation created in `server/` for the recruitment, referral, HR probation, and reward-management platform.

> **Important:** The existing React + Vite frontend (`src/`) remains untouched and deploys independently to Cloudflare Pages without bundling Mongoose or exposing backend secrets.

---

## 1. Connection & Environment Setup

- Connection manager: `server/src/db/mongo.ts` (`connectToDatabase()`, `disconnectFromDatabase()`, `pingDatabase()`).
- Environment loader & validator: `server/src/config/env.ts` (`getDatabaseConfig()`, `getFullBackendConfig()`).
- Connection verification script: `server/src/scripts/checkDb.ts` (`npm run db:check` inside `server/`).

Required backend environment variables (configured strictly in local `.env` or server secrets — **never** prefixed with `VITE_`):

```env
MONGODB_URI=
MONGODB_DATABASE=
JWT_SECRET=
CRM_API_BASE_URL=
CRM_API_KEY=
```

Safety features implemented:
- Fails fast with clear error messages listing **missing variable names only**.
- Redacts MongoDB URIs and passwords before logging errors.
- Uses a cached connection promise to avoid opening duplicate pools.
- Uses `serverSelectionTimeoutMS: 5000` for quick failure diagnostics.

---

## 2. Planned Collections & Relationships (13 Models)

| # | Collection | File | Purpose & Key Constraints |
|---|---|---|---|
| 1 | `users` | `user.model.ts` | Login accounts; unique lowercase `email`, optional sparse unique `mobileNumber`, `passwordHash` (`select: false`), `roles[]` (supports dual `candidate` + `referrer`), sparse unique `referralCode`. |
| 2 | `userprofiles` | `user.model.ts` | 1:1 profile linked via `userId`. Referrers can register without uploading a CV. |
| 3 | `candidateidentities` | `candidate.model.ts` | Decoupled from `users` (`userId` optional/sparse unique) so referrers can become candidates later on the same account. `crmCandidateId` stored ONLY after manual admin linking. |
| 4 | `candidateverifications` | `candidate.model.ts` | Admin duplicate-review workflow **before** calling CRM Add Candidate API (`crmSubmissionPermitted` defaults to `false`). |
| 5 | `resumerecords` | `candidate.model.ts` | Private storage reference (`storageProvider`, `storageKey`, `isPublic: false` immutable) + SHA-256 `cvFingerprint` index. |
| 6 | `candidateapplications` | `candidate.model.ts` | **No recruitment-stage timeline statuses.** Unique compound index `{ candidateIdentityId, jobVacancyId, cvFingerprint }` prevents duplicate submissions for the SAME CV + SAME job while allowing the same CV for DIFFERENT jobs. |
| 7 | `referrals` | `referral.model.ts` | Protected attribution (`attributionLocked` defaults `true`), pre-validate guard blocking self-referral (`referrerUserId !== referredUserId`). |
| 8 | `rewardcatalog` | `referral.model.ts` | Configurable reward definitions for manual admin selection initially. |
| 9 | `referralrewards` | `referral.model.ts` | Tracks reward lifecycle (`pending_probation` → `eligible` → `approved` / `rejected` → `disbursed`), unlocked ONLY after manual HR probation confirmation + admin approval. |
| 10 | `employmentrecords` | `employment.model.ts` | HR-managed joining records (CRM does NOT provide joining APIs). |
| 11 | `probationrecords` | `employment.model.ts` | Configurable `durationDays`, `expectedEndDate`, `extensions[]` audit history, and manual HR completion confirmation (`confirmedByUserId`, `confirmedAt`). |
| 12 | `adminauditlogs` | `system.model.ts` | Immutable log of sensitive admin, HR, CRM-linking, referral and reward actions. |
| 13 | `notifications` | `system.model.ts` | Internal in-app / outbound notification records. |

---

## 3. CRM Boundary Rules

Supported external CRM APIs (called **only from the backend**):
- **Add Candidate API** (called only after manual duplicate verification sets `crmSubmissionPermitted: true`).
- **Job Vacancies API**.

NOT provided by the CRM (must NOT be assumed or scraped):
- Candidate Search API
- Recruitment Status API
- Joining Status API
- Probation Status API

---

## 4. Roles & Access Control (RBAC)

Defined in `server/src/models/roles.ts`:
- `super_admin`
- `recruitment_admin`
- `hr_admin`
- `reward_admin`
- `candidate`
- `referrer`

A single account may hold both `candidate` and `referrer`. Backend middleware (Phase 2+) must enforce permissions on every protected route.

---

## 5. Testing MongoDB Connectivity Locally

```powershell
cd server
npm install
npm run typecheck
npm run db:check
```

`npm run db:check` will exit with code `0` and print `[DB Check OK]` **only** when `MONGODB_URI` and `MONGODB_DATABASE` are configured and an actual MongoDB `admin.ping` succeeds.
