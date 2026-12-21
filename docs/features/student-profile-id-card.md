# SP-05 — Student Profile & Digital ID Card

**Status:** Implemented (Frontend SP-05 profile & digital ID card API integration completed; live authenticated browser E2E pending test student credentials)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`)
**API Contract Source:** [`docs/api/student-auth-and-context.md`](../api/student-auth-and-context.md), [`docs/api/student-institute-apis.md`](../api/student-institute-apis.md)

## Overview

Implements the `/profile` experience inside the existing Student Portal shell and design system. Integrates the mounted read-only Student Profile and Digital Student ID Card endpoints scoped by the active institute, renders CRM-compatible Code128 barcodes from backend-issued active card credentials only, and preserves existing global account security management (change password, active session review/revocation, theme, institute switching, and logout).

## API Integration (Actual Mounted Endpoints)

| Section | Endpoint Used | Status | Notes |
| --- | --- | --- | --- |
| Identity Header | `GET /v1/student/institutes/:instituteId/profile` (with context fallback while loading) | **Integrated** | Displays full name, photo/initials, `student_code`, real profile `status`, institute name, and email (account email or profile email). |
| Academic Information | Cached `GET /v1/student/institutes/:instituteId/context` + `profile.branches` | **Integrated** | Institute, timezone, unique branch(es), multiple active/on-hold course enrollments, enrollment codes, statuses, assigned batches, and roll numbers without duplicating the student profile. |
| Extended Profile Details | `GET /v1/student/institutes/:instituteId/profile` | **Integrated (read-only)** | Displays personal identity (`date_of_birth`, `gender`, `status`, `login_code`), contact (`email`, `phone`), address (`address`, `city`, `state`, `postal_code`), guardian list (`guardian_information` array), and education background (`education_information`). |
| Digital Student ID Card | `GET /v1/student/institutes/:instituteId/id-card` | **Integrated (read-only)** | Renders active cards only (`status === "active"`). Uses `jsbarcode` (`CODE128`) on a high-contrast white quiet-zone box matching `studentconnect-crm`. Handles `card: null` (missing/revoked/replaced), loading, error, restricted access, and cross-institute mismatch guards. Never substitutes `student_code` or student UUID. |
| Change Password | `POST /v1/auth/student/change-password` | **Preserved** | Reuses `PasswordField` + Zod rules (10–128 chars). Uses `skipAuthRefresh: true` so `401 INVALID_CREDENTIALS` maps cleanly without triggering token refresh rotation. Keeps current session active and revokes other sessions atomically. |
| Active Sessions | `GET /v1/auth/student/sessions` & `DELETE /v1/auth/student/sessions/:sessionId` | **Preserved** | Global across linked institutes (not institute-scoped). Highlights current session (logout used for current session), allows revoking other active sessions, handles loading/empty/error+Retry independently. |
| Theme, Switch Institute & Logout | `next-themes`, `clearInstituteSelection`, `useLogoutMutation()` | **Preserved** | Reuses existing SP-02/SP-03 primitives. |

## Backend Contract Notes

- **`guardian_information` shape:** `docs/api/student-institute-apis.md` lists `JsonObject | null`, but backend DB constraint `chk_students_guardians` and `student-portal.routes.ts` return a JSON array of guardian objects (`[]` when empty). Frontend Zod schema matches the actual backend array shape.
- **`last_name` nullability:** Backend allows `last_name: null`; frontend schema accepts nullable `last_name`.
- **`education_information` flexibility:** Backend DB allows arbitrary JSON object keys (integration tests pass `{ institution, class }`, CRM uses `{ school_name, board, qualification, passing_year, percentage }`). Frontend preserves and humanizes both.
- **Barcode format:** Backend currently returns `barcode_format: "code128"` with no per-institute QR/both configuration. QR-only display is explicitly deferred until backend configuration exists.

## Verification Notes

- Verified via `npm run typecheck`, `npm run lint`, `npm run build` (clean pass, `/profile` static shell builds cleanly).
- Verified schema parsing, helper behavior, strict revoked/replaced/null rejection, and exact `jsbarcode` CODE128 bar-pattern parity against `studentconnect-crm`.
- Verified live backend routes (`GET .../profile` and `GET .../id-card`) are mounted on `http://localhost:4000/v1` (respond `401 UNAUTHENTICATED` without token).
- Verified no `console.*`, `localStorage`, or `sessionStorage` usage in `features/profile/`.
- Live authenticated browser E2E checks (real student credentials, multi-institute switching, CRM optical scanner test with an active issued card, revoked/replaced lifecycle, restricted membership, light/dark mobile/desktop screenshots) remain outstanding and require live test student accounts.
