# SP-04 — Student Dashboard

**Status:** Integrated (Frontend SP-04 connected to `GET /v1/student/institutes/:instituteId/dashboard`, practice APIs, and institute-scoped notification contracts)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`)
**API Contract Source:** [`docs/api/README.md`](../api/README.md)

## Overview

Implements the mobile-first Student Portal dashboard at `/home` using the existing application shell, design system tokens, authenticated student session, validated institute context, and synchronized `docs/api/` contracts. Zero mock data, fabricated statistics, placeholder balances, or unsupported announcements are rendered.

## API Integration (Actual Mounted Endpoints)

| Dashboard Section | Data Source | Status | Entitlement / Scoping Notes |
| --- | --- | --- | --- |
| Welcome, greeting, courses & batches | `GET /v1/student/institutes/:instituteId/dashboard` (context fallback during initial load) | `INTEGRATED` | Uses institute-local timezone, student name/code/photo, and active/on-hold enrollments with assigned batches and roll numbers. |
| Today's Schedule & Upcoming Lectures | Dashboard `academic.schedule` (`today_lectures`, `upcoming_lectures`) | `INTEGRATED` | Hidden when `academic.enabled` is false. Renders institute-local times/dates and status badges. |
| Attendance Summary KPI | Dashboard `academic.attendance.summary` | `INTEGRATED` | Hidden when `academic.enabled` is false. Uses backend `lectures.attendance_percentage`; preserves `—` when `null` or zero denominator. Keeps daily attendance distinct. |
| Pending Assignments | Dashboard `academic.assignments.pending` | `INTEGRATED` | Hidden when `academic.enabled` is false. Shows `Returned` / `Pending` status and due date; links to `/learn`. |
| Upcoming Examinations & Recent Results | Dashboard `academic.examinations` | `INTEGRATED` | Hidden when `academic.enabled` is false. Strictly labeled `Official` and kept separate from practice tests per `DECISIONS.md [003]`. |
| Practice Accuracy KPI & Practice Tests | `GET .../practice-progress` and `GET .../practice-tests` | `INTEGRATED` | Hidden when `academic.enabled` is false. Kept strictly labeled `Practice` / `Practice Only`. |
| Fee Overview & Installments | Dashboard `finances.summary` | `INTEGRATED` | Hidden independently when `fees.enabled` is false. Shows authoritative balances, `MULTI` currency note, overdue and upcoming installments. |
| Recent Notifications & Unread Count | Dashboard `notifications` (`recent`, `unread_count`) | `INTEGRATED` | Uses backend-scoped recent notifications and authoritative `unread_count` with zero redundant `/student/notifications` request on `/home`. |
| Standalone Notification Helpers | `GET /v1/student/notifications?institute_id=...`, `GET .../unread-count?institute_id=...` | `INTEGRATED` | Temporary client-side institute/expiry filtering removed. Not invoked redundantly on `/home`. |
| Announcements | Dashboard `announcements` (`available: false`) | `HIDDEN` | Remains unsupported in backend; omitted from UI. |
| Quick Actions | Navigation config (`config/navigation.ts`) | `INTEGRATED` | Links only to existing routes, respecting `academic.enabled`. |

## Institute Switching & Isolation

- Dashboard query keys nest under `["student", "institute-scoped", authId ?? "anonymous", instituteId, "dashboard", ...]`, automatically canceled and purged on `selectInstitute()` and logout.
- Queries are disabled while `isTransitioning` is `true` and gated by institute entitlements and backend-provided module availability.
- `StudentAppShell` keys `<main>` content by `institute.id`, preventing stale component state across switches.
- Loading, empty, error (with Retry), and hidden unavailable states avoid displaying misleading zero values or fake placeholders.
