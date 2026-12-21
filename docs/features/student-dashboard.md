# SP-04 — Student Dashboard

**Status:** Implemented (Frontend SP-04; partial real API integration, missing backend modules honestly surfaced)  
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`)  
**API Contract Source:** [`docs/api/README.md`](../api/README.md)

## Overview

Implements the mobile-first Student Portal dashboard at `/home` using the existing application shell, design system tokens, authenticated student session, validated institute context, and synchronized `docs/api/` contracts. Zero mock data, fabricated statistics, or unsupported endpoints are used.

## API Integration (Actual Mounted Endpoints)

| Dashboard Section | Data Source | Status | Entitlement / Scoping Notes |
| --- | --- | --- | --- |
| Welcome, greeting, courses & batches | `GET /v1/student/institutes/:instituteId/context` (cached by shell) | `READY` | Zero extra API call. Supports 0, 1, or multiple active/on-hold enrollments and active batch assignments. Greeting and date use `institute.timezone`. |
| Today's Schedule | None (CRM-only `/timetables`, `/lectures`, `/holidays`) | `MISSING` | Gated by `academic.enabled`. Renders unavailable state (`Not enabled` vs `API pending`) with institute-local date & timezone. |
| Attendance Overview | None (CRM-only `/attendance/*`, `/attendance-sessions*`) | `MISSING` | Gated by `academic.enabled`. Renders honest `API pending` / `Not enabled` state with link to `/learn`. |
| Practice Accuracy KPI & Practice Tests | `GET /v1/student/institutes/:instituteId/practice-progress` & `GET /v1/student/institutes/:instituteId/practice-tests?limit=4&offset=0` | `PARTIAL` | Gated by `academic.enabled`. Strictly labeled `Practice` / `Practice Only` per `DECISIONS.md [003]`. Read-only discovery; attempt write APIs are pending. |
| Assignments & Official Exams | None (CRM-only) | `MISSING` | Strictly separated from Practice Tests. Renders honest `API pending` / `Not enabled` states. |
| Fee Overview | None (CRM-only `/fee-agreements*`, `/payments*`, `/receipts*`) | `MISSING` | Gated by `fees.enabled`. Renders unavailable state (`Not enabled` vs `API pending`). Displays linked course names when multiple courses exist. |
| Recent Updates (Notifications) | `GET /v1/student/notifications?limit=30&offset=0&unread_only=false` | `PARTIAL` | Requests use `instituteScoped: true` + `instituteId` for abort/staleness protection. Client filters strictly to `notification.institute_id === activeInstituteId` and excludes expired rows (`expires_at <= now`). General institute announcements API is missing. Does not call `/unread-count` or `read-all` due to cross-institute scoping defect. |
| Quick Actions | Navigation config (`config/navigation.ts` routes) | `READY` | Links only to existing routes (`/learn`, `/exams`, `/progress`, `/profile`), respecting `academic.enabled`. |

## Backend Blockers Identified

1. **Timetables, lectures & holidays (`MISSING`):** No student endpoint exists for today's scheduled lectures, timings, subjects, batches, faculty, or institute holidays.
2. **Attendance (`MISSING`):** No student endpoint exists for overall or course/subject-specific attendance summaries or lecture/daily attendance history.
3. **Assignments & submissions (`MISSING`):** No student endpoint exists for pending assignments, due dates, submission status, or feedback.
4. **Offline & online competitive examinations (`MISSING`):** No student endpoint exists for formal exam schedules, papers, official published results, or online competitive attempt execution.
5. **Fees, installments & overdue status (`MISSING`):** No student endpoint exists for course-specific fee balances, upcoming installments, due dates, overdue status, payments, or receipts.
6. **Institute announcements (`MISSING`):** No student announcements endpoint exists. Only system-generated notifications (`practice_test_available`, `online_exam_published`, `exam_scheduled`, `results_published`, `student_achievement_verified`) are available.
7. **Notifications multi-institute & expiry gaps (`PARTIAL`):** `GET /v1/student/notifications` lacks `:instituteId` / `?institute_id=` filtering and does not exclude rows where `expires_at <= now()`. Client-side filtering only inspects the fetched page (`limit=30`), so older notifications for the active institute can be crowded out if a student has 30+ newer notifications in another institute.
8. **Practice test attempt write APIs (`PARTIAL`):** Practice tests are read-only discovery today; starting, resuming, saving, or submitting attempts is unimplemented.
9. **Achievements omitted intentionally (`PARTIAL` defect):** `GET /v1/student/achievements` is not called by the dashboard due to known multi-institute `.maybeSingle()` `500` breakage and RLS `!inner` join defect returning `[]`.

## Institute Switching & Isolation

- Dashboard query keys nest under `["student", "institute-scoped", authId ?? "anonymous", instituteId, "dashboard", ...]`, automatically canceled and purged on `selectInstitute()` and logout.
- Queries are disabled while `isTransitioning` is `true` and when required entitlements are disabled.
- `StudentAppShell` keys `<main>` content by `institute.id`, preventing stale component state when switching institutes.
- Every section handles loading, empty, error (with Retry), and unavailable states independently.
