# SP-11 — Examination Discovery & Details

**Status:** Implemented (Connected to SP-BE-13 student examination discovery APIs; live authenticated student browser verification requires student session credentials)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`), SP-04 (`docs/features/student-dashboard.md`), SP-06 (`docs/features/courses-batches-schedule.md`)
**API Contract Source:** [`docs/api/student-examinations.md`](../api/student-examinations.md)

## Overview

Implements the mobile-first student Examination Discovery & Details module inside the **Examinations** navigation group, reusing `lib/http.ts`, shared dashboard section states (`DashboardSectionSkeleton`, `DashboardSectionEmpty`, `DashboardSectionError`), `components/ui/` primitives, and existing institute-scoped query key conventions. Zero CRM endpoints, zero mock examination records, zero attempt creation, and strict separation between formal examinations and practice tests (`DECISIONS.md [003]`).

## Routes (all gated by `academic.enabled`, `export const instant = false`)

| Route | Component | Purpose |
| --- | --- | --- |
| `/exams` | `ExamsListView` | My Examinations workspace with status tabs (`All`, `Upcoming`, `Available`, `Completed`, `Closed`), course/subject/type filters, debounced search, pagination, refresh, and distinct Online/Offline cards. Supports `?course=`, `?subject=`, `?type=`, `?status=`, and `?search=` query params. |
| `/exams/[examId]` | `ExamDetailView` | Examination details tailored to `offline` (read-only schedule, papers, instructions, participation, official result status) and `online_competitive` (schedule window, marking scheme, attempt limits, participation, instructions, authoritative countdown with auto-refetch on boundary transition, and future attempt runner integration point without non-functional Start/Resume buttons). |
| `/exams/practice` | `PracticeTestsView` | Separate read-only Practice Tests discovery page reusing existing `useDashboardPracticeTests` and `useDashboardPracticeProgress` hooks, labeled `Practice Only`. |
| `/learn/courses/[courseId]` | `CourseExamsSection` | Embedded course-scoped examinations card inside SP-06 `CourseDetailView` reusing `useStudentExams` and `ExamCard`. |

## API Endpoints Integrated

- `GET /v1/student/institutes/:instituteId/exams` (`type`, `purpose`, `exam_type`, `course_id`, `subject_id`, `batch_id`, `status`, `from_date`, `to_date`, `search`, `limit`, `offset`)
- `GET /v1/student/institutes/:instituteId/exams/:examId`
- Reuses existing dashboard practice hooks (`GET .../practice-tests`, `GET .../practice-progress`) on `/exams/practice`.

## Backend Contract Notes & Honesty Constraints

- **Fields omitted by backend contract:** `student-exams.routes.ts` does not return `venue`, `reporting_time`, or `passing_criteria`. These are never fabricated in the UI; offline exam details display persisted `papers` schedules/instructions and note that venue/reporting details are shared separately by the institute.
- **Marking scheme accuracy:** In `student-exams.routes.ts`, `marking.positive_marks` and `marking.negative_marks` represent total summed marks across question snapshots rather than per-question values. The UI displays them accurately as total positive / total negative marks (or `No negative marking` when `0`).
- **Tab grouping & pagination:** Backend `status` accepts a single enum (`upcoming`, `available`, `in_progress`, `completed`, `missed`, `cancelled`). For grouped tabs (`Available` = `available` + `in_progress`; `Closed` = `missed` + `cancelled`) and cross-tab counts, the list queries up to 100 matching records; when `pagination.total > 100`, single-status tabs use backend pagination directly and cross-tab counts are omitted rather than guessed.
- **No non-functional attempt controls:** `getCompetitiveAttemptIntegrationPoint` prepares `/exams/:examId/attempt` metadata for the future online attempt task without rendering fake Start or Resume buttons.
- **Server-authoritative availability:** Displayed status always comes from backend `availability_status` and `attempt_availability`. Countdown timers reference server `scheduled_start_at`/`scheduled_end_at` and automatically refetch from the backend once the boundary elapses.

## State, Caching & Security Rules

- All exam query keys nest under `["student", "institute-scoped", authId ?? "anonymous", instituteId, "exams", ...]` and include every filter parameter, so `selectInstitute()` and logout cancel and purge cached exam data.
- Views remount keyed by `activeInstituteId` so institute switches never display stale exam data.
- Zod schemas strip any unexpected/internal fields; no question contents, answer keys, or unpublished results are rendered.
