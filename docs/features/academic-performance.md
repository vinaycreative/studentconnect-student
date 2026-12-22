# SP-16 — Academic Performance & Progress

**Status:** Implemented (Connected to SP-BE-18 academic performance APIs)
**Builds on:** SP-15 (`docs/features/rankings-rewards-achievements.md`), SP-14 (`docs/features/exam-results-review.md`), SP-13 (`docs/features/practice-tests.md`), SP-07 (`docs/features/student-attendance.md`), SP-10 (`docs/features/assignments-submissions.md`)
**API Contract Source:** [`docs/api/student-institute-apis.md`](../api/student-institute-apis.md)

## Overview

Implements the consolidated student-facing Academic Performance & Progress workspace under `/progress` using authoritative SP-BE-18 backend aggregations and semantic SVG charts (zero external charting dependencies, zero invented overall academic scores, zero interpolated missing trend points).

## Routes

| Route | Component | Purpose |
| --- | --- | --- |
| `/progress` | `AcademicPerformanceView` | Consolidated overview with course & date-range filters, `Overview / Course Performance / Subject Performance / Attendance / Assignments / Examinations / Practice Progress` tabs, KPI tiles, multi-series trend chart, subject progress bars, active courses, recent activity, and quick links to **Rankings** and **Rewards & Achievements**. |
| `/progress/courses/[courseId]` | `CoursePerformanceView` | Individual enrollment performance with exam trend line chart, exam summary, assignment donut chart, attendance bar chart, and historical batch assignments. |
| `/progress/subjects/[subjectId]` | `SubjectPerformanceView` | Subject-level attendance, assignment completion, published examination marks, and separate monthly trends with links directly to `/learn/attendance/lectures`, `/learn/assignments`, and `/exams/results`. |

## API Endpoints Integrated

- `GET /v1/student/institutes/:instituteId/academic-performance`
- `GET /v1/student/institutes/:instituteId/academic-performance/courses/:courseId`
- `GET /v1/student/institutes/:instituteId/academic-performance/subjects/:subjectId`

## Honesty & Isolation Notes

- Practice progress is visually and logically separated (`Practice Only` badge) and excluded from formal examination averages.
- No invented composite "overall academic score" or synthetic delta percentages (`+4%`) are displayed.
- Missing/null trend months break SVG path segments cleanly instead of interpolating fake values.
- Daily attendance stays separate from lecture attendance inside `/learn/attendance`.
- All queries nest under `progressQueryKeys.instituteRoot(authId, instituteId)` and purge automatically on institute switches and logout.
- No backend files were modified.
