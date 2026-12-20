# Student Authentication, Session Management & Institute Context

**Status:** `MISSING`  
**Backend Source:** `src/middleware/student-auth.middleware.ts`, `src/middleware/auth-helpers.ts`, `src/utils/jwt.ts`, `supabase/migrations/20261217200000_be16_online_exam_attempts.sql`, `supabase/migrations/20261217200005_be17_student_identity_multitenancy.sql`, `src/config/env.ts`

---

## What Exists Today

### 1. Database Schema

- **`public.student_auth`** (RLS enabled, `REVOKE ALL` from `anon, authenticated`):
  - `id uuid PK`
  - `login_code text NOT NULL UNIQUE`
  - `email text UNIQUE` (nullable)
  - `phone text UNIQUE` (nullable)
  - `password_hash text` (nullable)
  - `status text NOT NULL DEFAULT 'pending'` (`pending` | `active` | `disabled`)
  - `last_login_at timestamptz`
  - `created_at`, `updated_at timestamptz`
- **`public.student_auth_sessions`** (RLS enabled, `REVOKE ALL` from `anon, authenticated`):
  - `id uuid PK`
  - `auth_id uuid NOT NULL REFERENCES student_auth(id) ON DELETE CASCADE`
  - `refresh_token_hash text NOT NULL UNIQUE`
  - `created_at`, `last_used_at`, `expires_at timestamptz` (`expires_at > created_at`)
  - `revoked_at timestamptz`
- **Multi-institute profile link** (`20261217200005_be17_student_identity_multitenancy.sql`):
  - `public.students.auth_id uuid REFERENCES public.student_auth(id) ON DELETE SET NULL`
  - Partial unique index: `uq_students_institute_auth_id ON public.students(institute_id, auth_id) WHERE auth_id IS NOT NULL`
  - One global `student_auth` identity can link to active/inactive student profiles across multiple institutes (at most one per institute).

### 2. Reusable Middleware (`requireStudentAuth`)

Verifies `Authorization: Bearer <token>` using `HS256` JWT verification against `env.SUPABASE_JWT_SECRET` (Supabase-compatible JWT strategy) and checks the active session row via `adminDb()`.

**Required JWT Claims:**

```json
{
  "sub": "<student_auth.id UUID>",
  "role": "authenticated",
  "aud": "authenticated",
  "iss": "studentconnect:student-auth",
  "session_id": "<student_auth_sessions.id UUID>",
  "exp": 1700000900,
  "app_metadata": {
    "actor_type": "student"
  }
}
```

- `aud` may be the string `"authenticated"` or an array containing `"authenticated"`.
- Populates `req.studentAuth = { authId: claims.sub, sessionId: claims.session_id, accessToken: token }`.
- Does **not** populate `instituteId` or require `X-Institute-Id`. Institute-scoped routes currently take `:instituteId` in the URL path and look up `students(auth_id, institute_id, status='active')`.

**Middleware Error Responses (`401`):**

| Code | Condition |
|---|---|
| `UNAUTHENTICATED` | Missing `Authorization` header |
| `INVALID_TOKEN` | Non-Bearer scheme, malformed/bad signature, wrong `iss`/`aud`/claims, or DB lookup error on `student_auth_sessions` |
| `TOKEN_EXPIRED` | JWT `exp` claim elapsed |
| `SESSION_INVALID` | Session row missing or `session.auth_id !== claims.sub` |
| `SESSION_REVOKED` | `session.revoked_at !== null` |
| `SESSION_EXPIRED` | `session.expires_at <= now` |
| `ACCOUNT_DISABLED` | `student_auth.status !== 'active'` |

> **Security isolation:** Student JWTs use issuer `studentconnect:student-auth` and `app_metadata.actor_type = 'student'`, strictly isolated from institute staff auth (`requireInstituteAuth`) and platform admin auth (`requirePlatformAuth`).

---

## What Is Missing (Required Before Auth Feature Can Start)

No `/v1/auth/student/*` router is mounted in `src/app.ts`.

| Missing Capability | Notes / Reference Pattern |
|---|---|
| Student login | `POST /v1/auth/student/login` — verify `login_code` / `email` / `phone` + password; issue short-lived student access JWT + HttpOnly refresh cookie |
| Token refresh & rotation | `POST /v1/auth/student/refresh` — rotate refresh token hash in `student_auth_sessions` (backend has `buildRefreshCookieOptions` in `src/utils/http.ts`; compare with `/v1/auth/institute/refresh`) |
| Logout | `POST /v1/auth/student/logout` — revoke current session & clear refresh cookie |
| Session management | `GET /v1/auth/student/sessions`, `DELETE /v1/auth/student/sessions/:sessionId`, `DELETE /v1/auth/student/sessions` |
| Account activation & linking | Provision `student_auth` from CRM student profile, send activation/invite token, verify & set initial password (`pending` → `active`) |
| Forgot / reset / change password | Tokenized reset + authenticated password change (revoking other sessions as policy requires) |
| Current identity & institute list | `GET /v1/auth/student/me` returning `student_auth` info plus all linked active institute profiles (`student_id`, `institute_id`, `institute_name`, `slug`, `code`, branding summary, `status`) |
| Institute context & switch | Optional `POST /v1/auth/student/switch` or stateless `:instituteId` routing backed by server-side profile membership validation |
| Institute branding endpoint | Public or student-scoped endpoint for institute logo/colors/name/contact metadata (currently no branding endpoint exists for students) |
| Environment configuration | `src/config/env.ts` only has `INSTITUTE_*` and `PLATFORM_*` TTL/cookie/URL settings — no `STUDENT_ACCESS_TOKEN_TTL_SECONDS`, `STUDENT_REFRESH_TOKEN_TTL_SECONDS`, `STUDENT_REFRESH_COOKIE_NAME`, activation/reset TTLs, or base URLs |
| Automated tests | Zero integration tests for student JWT issuance, refresh, revocation, disabled accounts, or multi-institute switching |

---

## Multi-Institute Design Notes

- `student_auth` is global; `students` is tenant-scoped (`unique(institute_id, auth_id)`).
- Always scope institute-specific queries by `:instituteId` and resolve the active `students` row server-side using `(auth_id = req.studentAuth.authId, institute_id = :instituteId, status = 'active')`.
- Never trust client-supplied `student_id`.
- `requireStudentAuth` does **not** currently read `X-Institute-Id`, even though `lib/http.ts` sends `X-Institute-Id` on `/institutes/:uuid/` requests. Confirm whether future student endpoints will standardize on path `:instituteId`, `X-Institute-Id`, or both.
- Backend `CORS_ORIGINS` must include Student Portal origins so HttpOnly refresh cookies (`withCredentials: true`) work cross-origin in dev/prod.
