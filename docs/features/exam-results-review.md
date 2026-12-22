# SP-14 — Examination Results & Answer Review

**Status:** Implemented (Connected to SP-BE-16 official results & SP-BE-14 authorized competitive review APIs)
**Builds on:** SP-11 (`docs/features/examination-discovery.md`), SP-12 (`docs/features/examination-attempt.md`), SP-13 (`docs/features/practice-tests.md`)
**API Contract Source:** [`docs/api/student-examinations.md`](../api/student-examinations.md)

## Overview

Implements the student-facing Examination Results & Answer Review module strictly scoped to formal offline and online competitive examinations, keeping Practice Test results separate inside `/exams/practice`.

## Routes

| Route | Component | Purpose |
| --- | --- | --- |
| `/exams/results` | `ResultsListView` | Official results workspace with `All Results / Published / Pending` tabs, course/type/date-range filters, search, and distinct online/offline result cards. Concluded unpublished exams appear strictly as `Pending` with no marks or zero marks. |
| `/exams/results/[examId]` | `ResultDetailView` | Detailed result screen with `Result Overview`, `Answer Review` (online competitive only), and `Performance Analysis` tabs, multi-enrollment/attempt selector, hero outcome card, SVG donut breakdown chart, and subject/paper-wise marks breakdown. |
| `/exams/results/[examId]/attempts/[attemptId]/review` | `CompetitiveReviewPageView` | Direct authorized answer review route reusing `CompetitiveReviewPanel` with locked `403`/`409` availability states when review is not yet permitted by backend policy. |

## API Endpoints Integrated

- `GET /v1/student/institutes/:instituteId/exam-results`
- `GET /v1/student/institutes/:instituteId/exam-results/:examId`
- `GET /v1/student/institutes/:instituteId/exams/:examId/attempts/:attemptId/review` (lazy-fetched **only** when the student opens Answer Review)

## Security & Honesty Notes

- All result and review query keys nest under `["student", "institute-scoped", authId, instituteId, "exam-results", ...]` and are purged on institute switching/logout.
- `grade` is rendered strictly when non-null (never fabricated when the backend returns `null`).
- Question-level answer review is never offered for offline examinations.
- Competitive answer review is never pre-fetched on overview load and displays an honest locked state when the backend returns `403`/`409`.
- `individual_score_available` is explicitly distinguished from `published` official results.
- No backend files were modified.
