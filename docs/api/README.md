# Student Portal API Contracts & Readiness Matrix

**Source of Truth:** `vinaycreative/studentconnect-backend` @ `dev` (`f6a01a432009e993535272b540f1ab146811b4c0`)  
**Audited Against:** Local checkout of `studentconnect-backend` verified equal to `origin/dev` via `git ls-remote`  
**Audit Date:** 2026-12-20  
**Scope:** Documentation only — no backend or Student Portal code was changed.

> **Important:** Student-facing endpoints documented here are verified directly against Express routers, Zod schemas, SQL migrations, RLS policies, and middleware in `studentconnect-backend`. CRM administrative endpoints (`/v1/institutes/:instituteId/*`) are **not** usable by students and are listed only as gap references.

---

## Global API Conventions

Derived from `src/app.ts`, `src/middleware/error.middleware.ts`, `src/middleware/student-auth.middleware.ts`, and `src/utils/http.ts`:

- **Base URL:** Configured via `NEXT_PUBLIC_API_BASE_URL` in `lib/env.ts` (backend default port: `4000`).
- **Health Check:** `GET /health` → `{ "data": { "status": "ok" } }` (public).
- **Content-Type:** `application/json`; JSON body size limit `128kb` (`32kb` on public enquiries).
- **Request Tracing:** `X-Request-ID` header accepted (matches `/^[a-zA-Z0-9_-]{1,80}$/`) or generated via `randomUUID()` and echoed on responses.
- **CORS:** Global `cors({ origin: origins, credentials: true })` when `CORS_ORIGINS` is non-empty. `CORS_ORIGINS` **must** include Student Portal dev and production origins.
  - Note: `/v1/public/institutes` enquiry route explicitly overrides `credentials: false`; `/v1/public/institutes/:instituteIdentifier/achievements*` inherits global `credentials: true`.
- **Security Headers:** `helmet()` enabled; `X-Powered-By` disabled.
- **Success Envelope:** `{ "data": <payload> }` (matches `ApiResponse<T>` in `types/api.ts`).
- **Paginated Envelope:** `{ "data": <payload>, "pagination": { "total": number, "limit": number, "offset": number } }` (matches `PaginatedResponse<T>` in `types/api.ts`).
  - Exception: public achievement endpoints return `total`, `limit`, and `offset` **inside** `data` rather than in a top-level `pagination` object.
- **Error Envelope:**
  ```json
  {
    "error": {
      "code": "ERROR_CODE",
      "message": "Human-readable error message"
    }
  }
  ```
  - `ZodError` → `400` `{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid request data" } }`
  - Unmatched route → `404` `{ "error": { "code": "NOT_FOUND", "message": "Route not found" } }`
  - Rate limit exceeded → `429` `{ "error": { "code": "RATE_LIMIT_EXCEEDED", "message": "Too many requests, please try again later" } }` + `Retry-After` header
  - Unhandled / unmapped errors (including unmapped Postgres/RPC errors) → `500` `{ "error": { "code": "INTERNAL_ERROR", "message": "Internal server error" } }`
- **Student Authentication Header:** `Authorization: Bearer <student_access_jwt>` (see [student-auth-and-context.md](./student-auth-and-context.md)).
- **`lib/http.ts` Alignment:** The Student Portal Axios client automatically attaches `Authorization: Bearer <token>`, sets `withCredentials: true`, and validates/attaches `X-Institute-Id` on `/institutes/:uuid/` URLs. Note that the backend's current student routes read `:instituteId` from the URL path (not from `X-Institute-Id`), and `CORS_ORIGINS` must allow the `X-Institute-Id` header during preflight (`cors` defaults to reflecting `Access-Control-Request-Headers`).

---

## Student-Facing API Readiness Matrix

Classifications reflect actual student-accessible backend availability as of `f6a01a4`.

> **Cross-cutting caveat:** Zero modules are classified `READY` because **student authentication / token issuance (`/v1/auth/student/*`) does not exist**, so no real browser client can authenticate against any mounted `/v1/student/*` route today, and **zero authenticated integration tests** cover `/v1/student/*`.

| # | Module | Status | Mounted Student Routes | Doc | Primary Gap / Blocker |
|---|---|---|---|---|---|
| 1 | Student auth, session management & institute context | `MISSING` | 0 (only `requireStudentAuth` middleware + DB tables) | [student-auth-and-context.md](./student-auth-and-context.md) | No `/v1/auth/student/*`, token issuance, refresh/logout, activation/reset, institute list/switch, or branding endpoint |
| 2 | Student profile & digital ID card | `MISSING` | 0 | [missing-student-modules.md](./missing-student-modules.md#2-student-profile--digital-id-card) | CRM-only (`/students*`, `/student-id-cards*`); no student routes or RLS |
| 3 | Course enrollments & batch information | `MISSING` | 0 | [missing-student-modules.md](./missing-student-modules.md#3-course-enrollments--batch-information) | CRM-only (`/admissions`, `/enrollments`, `/batches`, `/courses`, `/subjects`); no student routes or RLS |
| 4 | Timetables, lectures & academic holidays | `MISSING` | 0 | [missing-student-modules.md](./missing-student-modules.md#4-timetables-lectures--academic-holidays) | CRM-only (`/timetables`, `/lectures`, `/holidays`); no student routes or RLS |
| 5 | Daily & lecture attendance | `MISSING` | 0 | [missing-student-modules.md](./missing-student-modules.md#5-daily--lecture-attendance) | CRM-only (`/attendance/*`, `/attendance-sessions*`, `/students/:studentId/attendance-history`); no student routes or RLS |
| 6 | Fees, installments & receipts | `MISSING` | 0 | [missing-student-modules.md](./missing-student-modules.md#6-fees-installments--receipts) | CRM-only (`/fee-agreements*`, `/payments*`, `/receipts*`, `/fee-adjustments`); no student routes or RLS |
| 7 | Academic materials & private file access | `MISSING` | 0 | [missing-student-modules.md](./missing-student-modules.md#7-academic-materials--private-file-access) | CRM-only metadata; `shared_files` has no binary storage/signed URL provider |
| 8 | Assignments, submissions & evaluation feedback | `MISSING` | 0 | [missing-student-modules.md](./missing-student-modules.md#8-assignments-submissions--evaluation-feedback) | CRM-only; no student view/submit/feedback routes; no binary file transfer |
| 9 | Offline examinations & published results | `MISSING` | 0 | [missing-student-modules.md](./missing-student-modules.md#9-offline-examinations--published-results) | CRM-only (`/academic-exams*`, `/students/:studentId/exam-results*`); no student schedule/result routes |
| 10 | Online competitive exams & attempt management | `MISSING` | 0 | [student-practice-tests.md](./student-practice-tests.md#online-competitive-examinations--attempt-management-missing) | Schema + CRM config only; no start/resume/save/submit APIs, expiry worker, or official result integration; BE-15 unapproved |
| 11 | Practice tests & answer review | `PARTIAL` | 4 read-only | [student-practice-tests.md](./student-practice-tests.md#practice-tests--answer-review-partial) | Read APIs exist; missing auth login and attempt start/save/submit write APIs; minor discovery/response quirks |
| 12 | Rankings, rewards & achievements | `PARTIAL` | 1 ranking + 3 achievement + 2 public | [rankings-rewards-achievements.md](./rankings-rewards-achievements.md) | Multi-institute bug + RLS `!inner` join bug on `GET /v1/student/achievements`; unmapped BE-19 error codes; missing online results & photo storage |
| 13 | Academic performance & progress | `PARTIAL` | 1 (practice progress only) | [missing-student-modules.md](./missing-student-modules.md#13-academic-performance--progress) | Practice progress exists; formal `/academic-reports/*` is CRM-only with no student route |
| 14 | Student notifications | `PARTIAL` | 5 | [student-notifications.md](./student-notifications.md) | RLS-backed APIs exist; missing auth login, `:instituteId` scoping/filter, `expires_at` filter, reminders & non-exam triggers |

---

## Blockers Before Starting Student Authentication

1. **No student auth endpoints or credential lifecycle:** Implement `/v1/auth/student/*` (login, refresh cookie rotation, logout, session list/revoke, password setup/activation/reset/change, `me`, linked institutes list/switch, and `STUDENT_*` TTL/cookie env vars).
2. **Institute context & branding discovery:** Provide a student-safe linked-institutes list and minimal institute branding endpoint so the portal can select/switch active institutes without requiring CRM permissions.
3. **CORS configuration:** Add Student Portal dev/prod origin(s) to backend `CORS_ORIGINS`.
4. **No authenticated student tests:** Zero tests in `tests/` authenticate with a student JWT (only a single unauthenticated `401` check on `/rankings`). Add end-to-end tests covering multi-institute isolation, token expiry/revocation, and RLS behavior before relying on mounted `/v1/student/*` routes.
5. **Known defects on mounted `/v1/student/*` routes:**
   - `GET /v1/student/achievements` omits `:instituteId` and uses `.maybeSingle()` on `students` (breaks multi-institute identities with `500 ACHIEVEMENT_HISTORY_FAILED`).
   - `GET /v1/student/achievements` uses `userDb(token)` with `!inner` joins on `academic_exam_ranking_entries`, `academic_exam_rankings`, and `academic_exams` — **none** of which have student RLS `SELECT` policies (returns `[]` for real student JWTs).
   - `POST`/`DELETE /v1/student/achievements/:achievementId/consent` and `GET /v1/public/institutes/:identifier/achievements*` pass Postgres error codes to `mapAcademicPgError`, which does not map BE-19 codes — returning `500 INTERNAL_ERROR` instead of `400`/`403`/`404`/`409`.
   - `BE-15` product decisions (competitive duration/attempts, defaults, negative totals, expiry worker, reattempts, tie rewards, practice question reuse, media retention, load targets) remain unapproved.
   - Shared object storage provider/policy is unapproved (blocks materials, assignments, and public student photos).

---

## Notes on Backend Documentation Drift

- `studentconnect-backend/docs/features/be-20-final-examination-integration-verification.md` states `origin/dev` is `baa633d` without BE-16–BE-19. In reality, PR #5 merged BE-16–BE-20 into `dev` at `f6a01a4`.
- `studentconnect-backend/docs/api/academic-achievements.md` claims requesting `photo` returns `409 PUBLIC_PHOTO_STORAGE_UNAVAILABLE`. In code, SQL raises `55000` `PUBLIC_PHOTO_STORAGE_UNAVAILABLE`, which is unmapped in `mapAcademicPgError` and currently returns `500 INTERNAL_ERROR`.
