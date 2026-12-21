# SP-05 — Student Profile & Digital ID Card

**Status:** Implemented (Frontend SP-05; profile and digital ID read APIs are now available but are not yet integrated)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`)
**API Contract Source:** [`docs/api/student-auth-and-context.md`](../api/student-auth-and-context.md), [`docs/api/student-institute-apis.md`](../api/student-institute-apis.md)

## Overview

Implements the `/profile` experience inside the existing Student Portal shell and design system. Displays all currently available read-only student identity and academic enrollment data, renders a clean CR80-proportioned Digital Student ID Card preview without fabricating scan codes or tokens, honestly surfaces missing backend contracts, and wires full real account security management (change password, active session review/revocation, theme, institute switching, and logout).

## API Integration (Actual Mounted Endpoints)

| Section | Endpoint Used | Status | Notes |
| --- | --- | --- | --- |
| Identity Header & Basic Profile | Cached `GET /v1/student/institutes/:instituteId/context` + in-memory login `account` | **Ready (basic fields)** | Displays full name, photo/initials, `student_code`, active status, institute name/logo, `login_code`, and `email` (when available from login). Zero extra API call. |
| Academic Information | Cached `GET /v1/student/institutes/:instituteId/context` | **Ready** | Institute, timezone, unique branch(es), multiple active/on-hold course enrollments, enrollment codes, statuses, assigned batches, and roll numbers without duplicating the student profile. |
| Extended Profile Details | Available, not currently called: `GET /v1/student/institutes/:instituteId/profile` | **Integration required** | Replace unavailable placeholders with allowlisted DOB, gender, contact/address, guardian and education fields. Keep read-only. |
| Digital Student ID Card | Available, not currently called: `GET /v1/student/institutes/:instituteId/id-card` | **Integration required** | Render only the active backend-issued card. Handle `card:null`; use returned `barcode_format`/`barcode_value` (Code128 default), never synthesize scanner credentials or show revoked credentials. |
| Change Password | `POST /v1/auth/student/change-password` | **Ready** | Reuses `PasswordField` + Zod rules (10–128 chars). Uses `skipAuthRefresh: true` so `401 INVALID_CREDENTIALS` maps cleanly without triggering token refresh rotation. Keeps current session active and revokes other sessions atomically. |
| Active Sessions | `GET /v1/auth/student/sessions` & `DELETE /v1/auth/student/sessions/:sessionId` | **Ready** | Global across linked institutes (not institute-scoped). Highlights current session (logout used for current session), allows revoking other active sessions, handles loading/empty/error+Retry independently. |
| Theme, Switch Institute & Logout | `next-themes`, `clearInstituteSelection`, `useLogoutMutation()` | **Ready** | Reuses existing SP-02/SP-03 primitives. |

## Frontend Integration Corrections

1. Call the profile endpoint with the selected institute and map only its student-facing response fields.
2. Call the ID card endpoint and handle missing, revoked/replaced card states; render the actual returned barcode format/value and retain scanner compatibility.
3. The backend contract currently returns Code128 as the format; do not assume configurable QR/both unless the backend response supports it.
4. CRM scanner regression still requires a real active card and local authenticated end-to-end setup; it is not a missing Student API contract.

## Verification Notes

- Static/build verification (`typecheck`, `lint`, `build`) and SSR route check on `/profile` are recorded in the SP-05 summary.
- Live authenticated browser E2E verification requires real student credentials (multi-course, multi-institute) and an active issued ID card for scanner compatibility checks.
