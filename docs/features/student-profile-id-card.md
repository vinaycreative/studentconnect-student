# SP-05 — Student Profile & Digital ID Card

**Status:** Implemented (Frontend SP-05; account security fully wired, extended profile & digital ID card blocked on missing student-facing backend APIs)  
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`)  
**API Contract Source:** [`docs/api/student-auth-and-context.md`](../api/student-auth-and-context.md), [`docs/api/missing-student-modules.md`](../api/missing-student-modules.md#2-student-profile--digital-id-card)

## Overview

Implements the `/profile` experience inside the existing Student Portal shell and design system. Displays all currently available read-only student identity and academic enrollment data, renders a clean CR80-proportioned Digital Student ID Card preview without fabricating scan codes or tokens, honestly surfaces missing backend contracts, and wires full real account security management (change password, active session review/revocation, theme, institute switching, and logout).

## API Integration (Actual Mounted Endpoints)

| Section | Endpoint Used | Status | Notes |
| --- | --- | --- | --- |
| Identity Header & Basic Profile | Cached `GET /v1/student/institutes/:instituteId/context` + in-memory login `account` | **Ready (basic fields)** | Displays full name, photo/initials, `student_code`, active status, institute name/logo, `login_code`, and `email` (when available from login). Zero extra API call. |
| Academic Information | Cached `GET /v1/student/institutes/:instituteId/context` | **Ready** | Institute, timezone, unique branch(es), multiple active/on-hold course enrollments, enrollment codes, statuses, assigned batches, and roll numbers without duplicating the student profile. |
| Extended Profile Details | None (`GET /v1/student/institutes/:instituteId/profile` missing) | **Blocker** | Read-only unavailable rows for DOB & gender, contact info, address, guardian info, and education background. |
| Digital Student ID Card | None (`GET /v1/student/institutes/:instituteId/id-card` missing) | **Blocker** | Renders preview identity shell only. Does **not** generate tokens, install barcode/QR dependencies prematurely, substitute student UUID/`student_code` as scanner credentials, or expose revoked credentials. |
| Change Password | `POST /v1/auth/student/change-password` | **Ready** | Reuses `PasswordField` + Zod rules (10–128 chars). Uses `skipAuthRefresh: true` so `401 INVALID_CREDENTIALS` maps cleanly without triggering token refresh rotation. Keeps current session active and revokes other sessions atomically. |
| Active Sessions | `GET /v1/auth/student/sessions` & `DELETE /v1/auth/student/sessions/:sessionId` | **Ready** | Global across linked institutes (not institute-scoped). Highlights current session (logout used for current session), allows revoking other active sessions, handles loading/empty/error+Retry independently. |
| Theme, Switch Institute & Logout | `next-themes`, `clearInstituteSelection`, `useLogoutMutation()` | **Ready** | Reuses existing SP-02/SP-03 primitives. |

## Backend Blockers Identified

1. **Student Profile API (`MISSING`):** No student-facing route exists for `GET /v1/student/institutes/:instituteId/profile` (date of birth, gender, institute-record phone/email, address, guardian details, education background). Existing `/v1/institutes/:instituteId/students*` routes are CRM-only.
2. **Student Digital ID Card API (`MISSING`):** No student-facing route exists for `GET /v1/student/institutes/:instituteId/id-card` returning the active backend-issued `card_token`, `source`, `status` (`active` | `revoked`), `issued_at`, or replacement/revocation state. Existing `/v1/institutes/:instituteId/student-id-cards/*` routes are CRM-only.
3. **Persisted ID Card Format Config (`MISSING`):** In `studentconnect-crm`, the Code 128 / QR / both format selector (`id-card-management-view.tsx`) is currently a client-side session dropdown rather than a persisted institute configuration field returned by the backend.
4. **CRM Scanner Verification (`BLOCKED`):** Cannot verify scanning a live digital ID card through the CRM attendance scanner until a student-facing active ID card endpoint returns a real `card_token` and persisted barcode format configuration.
5. **Library Policy:** `jsbarcode` / QR libraries were intentionally **not** added yet to avoid unused dependencies until real backend `card_token` rendering is unblocked.

## Verification Notes

- Static/build verification (`typecheck`, `lint`, `build`) and SSR route check on `/profile` are recorded in the SP-05 summary.
- Live authenticated browser E2E verification requires real student credentials (multi-course, multi-institute) and active backend profile/ID card contracts for full SP-05 acceptance.
