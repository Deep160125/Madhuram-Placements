# CRM Integration Documentation

> **Status:** Preparation complete — **live CRM integration is NOT yet complete.** Do not enable live calls until all missing specifications below are confirmed.

---

## 1. Confirmed CRM Details

- **CRM API Host:** `http://129.121.134.35:5000`
- **Confirmed API URLs:**
  1. **Jobs API:** `http://129.121.134.35:5000/api/jobs?`
  2. **Options API:** `http://129.121.134.35:5000/api/options`
- **Partial Auth Info:**
  - Development guest-login request body example:
    ```json
    { "role": "Admin" }
    ```
  - Response includes a JWT in the `"token"` field.
  - **Login endpoint URL and HTTP method are NOT yet confirmed.**

---

## 2. Security Requirements

- **Do NOT use a guest Admin login in production.** Provision a dedicated, least-privilege production integration account with confirmed permissions.
- **Do NOT hardcode any guest JWT** in source code, React components, `localStorage`, or GitHub.
- **Backend-only token handling:** All CRM credentials and JWTs stay exclusively in `server/.env` and in-memory inside `server/src/services/crm/crmAdapter.ts`.
- **Transport security:** `http://129.121.134.35:5000` is plain HTTP (unencrypted). Request **HTTPS** (or a private encrypted tunnel) before sending production credentials, JWTs, or candidate CVs.
- **Zero sensitive logging:** Never log JWTs, passwords, cookies, or candidate personal data.
- **Duplicate & submission safety:**
  - Same candidate + same job + same CV remains blocked (`409 Already Applied`).
  - Same candidate can apply to different jobs with the same CV.
  - Existing CRM candidate verification remains a manual admin process (no invented CRM candidate-search API).
  - Uncertain/timed-out Add Candidate requests are marked `reconciliation_required` — never blindly retried.

---

## 3. Missing Specifications Required Before Live Wiring

### Authentication
- Exact login endpoint URL path (e.g., `/api/...`) and HTTP method.
- Production authentication mechanism (dedicated service account credentials vs API key vs scoped token).
- Exact auth header format (e.g., `Authorization: Bearer <token>` vs custom header).
- JWT expiry duration / refresh flow (if any).

### Jobs API (`http://129.121.134.35:5000/api/jobs?`)
- Confirmed HTTP method (`GET`?).
- Supported query parameters (e.g., pagination, status, search, industry, location).
- Exact JSON response schema and field mapping (vacancy ID, title, company, location, description, skills, experience, qualifications, employment type, active status).

### Options API (`http://129.121.134.35:5000/api/options`)
- Confirmed HTTP method (`GET`?) and whether authentication is required.
- Exact JSON response structure (e.g., industries, locations, job roles, departments, etc.).

### Add Candidate & Resume Upload API
- Exact endpoint URL(s) and HTTP method(s).
- Request content type (`application/json` vs `multipart/form-data`).
- Required/optional field names and allowed values.
- Whether the resume/CV is uploaded inside Add Candidate or via a separate endpoint (and exact multipart field name, accepted formats, size limits).
- Returned CRM Candidate ID JSON field path.
- Duplicate-candidate / validation error response formats.
- Whether idempotency keys are supported.
