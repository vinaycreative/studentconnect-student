# SP-02 — Student Authentication & Institute Context

**Status:** Implemented (Frontend SP-02)  
**API Contract Source:** [`docs/api/student-auth-and-context.md`](../api/student-auth-and-context.md)

## Overview

Implements the Student Portal authentication lifecycle, session restoration with single-flight refresh token rotation, protected route handling, institute membership discovery, automatic/manual institute selection, restricted/unavailable membership handling, and institute-specific context/branding foundation.

## Routes

- `/login` — Student login using login code or verified email + password
- `/activate` — Initial password setup from CRM activation email link (`?token=...`)
- `/forgot-password` — Verified-email password recovery request
- `/reset-password` — Password reset from email or institute-assisted credential (`?token=...`)
- `/student/activate` — Alias redirect to `/activate` (preserves `?token=...`, matches backend default `STUDENT_ACTIVATION_URL`)
- `/student/reset-password` — Alias redirect to `/reset-password` (preserves `?token=...`, matches backend default `STUDENT_PASSWORD_RESET_URL`)
- `/select-institute` — Protected post-login membership discovery, auto-selection (1 eligible membership), and multi-institute picker
- `/portal` — Protected minimal SP-02 active institute context view (student identity, institute branding, entitlements, and active enrollments summary; full app shell/dashboard/academics are out of scope for SP-02)

## Key Architecture & Security Decisions

- **Access token storage:** Memory only (Zustand `useStudentAuthStore` with no persistence middleware). Never written to `localStorage` or `sessionStorage`.
- **Refresh token handling:** Relies on backend `HttpOnly` cookie (`sc_student_refresh`, `SameSite=Lax`, path `/v1/auth/student`) via `withCredentials: true` and `POST /v1/auth/student/refresh` with empty JSON body `{}`. Client never stores the returned opaque `refresh_token` in web storage.
- **Single-flight refresh lock:** Concurrent 401s and React StrictMode double-mounts share one in-flight refresh promise (`features/auth/session-manager.ts`) to prevent triggering `REFRESH_REUSE_DETECTED`.
- **Rate-limit–safe session bootstrap:** Public auth routes only attempt cookie refresh on mount when a non-sensitive boolean hint (`sc_student_has_session = "1"`) is present in `localStorage`. Protected routes always attempt cookie refresh when no in-memory access token is held.
- **Institute isolation & staleness guards:**
  - `lib/http.ts` does not send `X-Institute-Id` (per contract, institute ID is path-scoped).
  - Query keys include both `authId` and `instituteId`.
  - Switching institutes increments `instituteEpoch`, aborts in-flight requests, removes previous institute queries, resets branding, validates fresh `GET /v1/student/institutes/:instituteId/context`, and commits only if the epoch is still current.
  - Institute branding colors are hex-validated before updating root CSS variables and automatically restored on switch/logout.
- **Safe redirects:** Protected route `next` parameters allow relative same-origin paths only (`/` prefix, not `//`).

## Deployment Requirements (External / Backend Env)

- Backend `CORS_ORIGINS` must include the Student Portal origin (e.g., `http://localhost:3001` in dev, production origin in prod) so credentialed requests and cookie-refresh `Origin` CSRF checks succeed.
- Backend `STUDENT_ACTIVATION_URL` and `STUDENT_PASSWORD_RESET_URL` may point to either `/activate` / `/reset-password` or `/student/activate` / `/student/reset-password` on the Student Portal origin.
- Shared identities without verified email have no self-service or institute-assisted recovery endpoint in the current backend contract; UI provides explicit guidance to contact support/institute administration.
