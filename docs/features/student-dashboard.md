# SP-04 — Student Dashboard

**Status:** Implemented (Frontend SP-04; backend dashboard aggregate is available but not yet integrated)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`)
**API Contract Source:** [`docs/api/README.md`](../api/README.md)

## Overview

Implements the mobile-first Student Portal dashboard at `/home` using the existing application shell, design system tokens, authenticated student session, validated institute context, and synchronized `docs/api/` contracts. Zero mock data, fabricated statistics, or unsupported endpoints are used.

## API Integration (Actual Mounted Endpoints)

| Dashboard Section | Data Source | Status | Entitlement / Scoping Notes |
| --- | --- | --- | --- |
| Welcome, greeting, courses & batches | `GET /v1/student/institutes/:instituteId/context` (cached by shell) | `READY` | Zero extra API call. Supports 0, 1, or multiple active/on-hold enrollments and active batch assignments. Greeting and date use `institute.timezone`. |
| Dashboard aggregate | `GET /v1/student/institutes/:instituteId/dashboard` | **Available; not currently called** | Integrate bounded aggregate and validate module disabled shapes. Announcements remain `{available:false,items:[]}`. |
| Today's Schedule | Dashboard `academic.schedule.today_lectures`; detail APIs `.../lectures`, `.../timetables`, `.../holidays` | **Available; not currently called** | Gated by academic entitlement; actual lecture records and institute-local dates. |
| Attendance Overview | Dashboard `academic.attendance.summary`; detail `.../attendance-summary` | **Available; not currently called** | Gated by `academic.enabled`; use authoritative summary and preserve null for no eligible denominator. |
| Practice Accuracy KPI & Practice Tests | Existing direct integration | `GET .../practice-progress` and `GET .../practice-tests` | Keep strictly labeled Practice per `DECISIONS.md [003]`. Full start/save/submit/retry APIs now exist; dashboard still does not provide an attempt UI. |
| Assignments & Official Exams | Dashboard pending assignments/upcoming exams; module APIs in API docs | **Available; not currently called** | Keep official exam results distinct from practice. |
| Fee Overview | Dashboard `finances.summary` and module installment endpoint | **Available; not currently called** | Gate independently on `fees.enabled`; use authoritative finance summary. |
| Recent Updates (Notifications) | `GET /v1/student/notifications?institute_id=:instituteId...`; `GET .../unread-count?institute_id=:instituteId` | **Existing integration requires correction** | Pass institute filter so backend scopes before page/count. Remove reliance on post-pagination client filtering. Announcements remain unsupported. |
| Quick Actions | Navigation config (`config/navigation.ts` routes) | `READY` | Links only to existing routes (`/learn`, `/exams`, `/progress`, `/profile`), respecting `academic.enabled`. |

## Frontend Integration Corrections

1. Integrate the bounded `/dashboard` aggregate for schedule, attendance, assignments, exams, results, finance and notifications; preserve independent disabled-module handling.
2. Change notification list and unread-count calls to send the selected `institute_id`; backend filtering and expiry exclusion occur before pagination/count.
3. Remove obsolete “API pending” states for supported modules. Keep announcements unavailable.
4. Keep practice data labeled separately from official results. SP-BE-15 practice writes are available, but no dashboard attempt UI is required by the aggregate contract.

## Institute Switching & Isolation

- Dashboard query keys nest under `["student", "institute-scoped", authId ?? "anonymous", instituteId, "dashboard", ...]`, automatically canceled and purged on `selectInstitute()` and logout.
- Queries are disabled while `isTransitioning` is `true` and when required entitlements are disabled.
- `StudentAppShell` keys `<main>` content by `institute.id`, preventing stale component state when switching institutes.
- Every section handles loading, empty, error (with Retry), and unavailable states independently.
