# SP-06 — Courses, Batches & Lecture Schedule

**Status:** Implemented (Frontend SP-06 connected to SP-BE-07 student academic endpoints; live authenticated student verification pending test account credentials)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`), SP-04 (`docs/features/student-dashboard.md`)
**API Contract Source:** [`docs/api/student-institute-apis.md`](../api/student-institute-apis.md)

## Overview

Implements the read-only, mobile-first student Courses, Batches, Lecture Schedule, Timetable, and Holidays module integrated into the existing **Learn** navigation section. Zero mock records, zero CRM endpoints, zero frontend lecture generation, and zero attendance inference from lecture status.

## Routes (all gated by `academic.enabled`, `export const instant = false`)

| Route | Component | Purpose |
| --- | --- | --- |
| `/learn` | `CourseListView` | My Courses listing supporting multiple simultaneous enrollments, status, duration, branch, assigned batches (current/upcoming/historical), and links to details/schedule/timetable. |
| `/learn/courses/[courseId]` | `CourseDetailView` | Course overview, enrollment records, assigned branches & batches with effective dates, curriculum subjects, assigned faculty, holidays, and 14-day upcoming lectures preview. |
| `/learn/batches/[batchId]` | `BatchDetailView` | Student's own batch details, associated course & branch, effective/historical assignment dates & roll number, assigned faculty, current week's lectures, and recurring batch timetable. No peer/member lists. |
| `/learn/schedule` | `LectureScheduleView` | Actual lecture occurrences in Day, Upcoming (14 days), and Weekly views with horizontal week strip, date navigation, course/batch filters, holiday banners, distinct status styling (`scheduled`, `in_progress`, `completed`, `rescheduled`, `cancelled`), and accessible lecture detail modal. |
| `/learn/timetable` | `TimetableView` | Recurring weekly timetable patterns (explicitly distinguished from generated lectures) with date window presets/custom range, course/batch filters, and institute/branch holidays panel. |

## API Endpoints Integrated

- `GET /v1/student/institutes/:instituteId/courses`
- `GET /v1/student/institutes/:instituteId/courses/:courseId`
- `GET /v1/student/institutes/:instituteId/batches` (helper + hook ready)
- `GET /v1/student/institutes/:instituteId/batches/:batchId`
- `GET /v1/student/institutes/:instituteId/timetables` (`from_date`, `to_date`, optional `course_id`, `batch_id`)
- `GET /v1/student/institutes/:instituteId/lectures` (`from_date`, `to_date`, optional `course_id`, `batch_id`)
- `GET /v1/student/institutes/:instituteId/holidays` (optional `from_date`, `to_date`, `course_id`)

## State & Caching Rules

- All query keys nest under `["student", "institute-scoped", authId ?? "anonymous", instituteId, "learn", ...]` and include filter parameters (`course_id`, `batch_id`, `from_date`, `to_date`), so `selectInstitute()` and logout cancel and purge them automatically.
- Day and Weekly views in `LectureScheduleView` share the Monday–Sunday week query range to avoid duplicate network requests when navigating between days within the same week.
- Reuses `lib/http.ts`, `dashboardLectureSchema`, `features/dashboard/utils.ts` formatting/timezone helpers, `features/dashboard/components/section-state.tsx`, and existing `components/ui/` primitives.
