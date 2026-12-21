# SP-13 — Practice Tests & Learning Experience

**Status:** Implemented (Connected to SP-BE-15 practice discovery, lifecycle, history, review, and progress APIs)
**Builds on:** SP-12 (`docs/features/examination-attempt.md`), SP-11 (`docs/features/examination-discovery.md`), SP-04 (`docs/features/student-dashboard.md`)
**API Contract Source:** [`docs/api/student-practice-tests.md`](../api/student-practice-tests.md)

## Overview

Implements the complete student-facing Practice Tests & Learning Experience while strictly reusing SP-12's attempt controller, question renderer, options selector, save status banner, question palette, and submission confirmation dialog. Practice caches, endpoints, and cross-tab sync channels stay fully isolated from competitive examinations.

## Routes

| Route | Component | Layout | Purpose |
| --- | --- | --- | --- |
| `/exams/practice` | `PracticeLibraryView` | App shell | Practice Tests library with status pill tabs (`All Tests`, `Not Attempted`, `In Progress`, `Completed`), backend-supported subject filter & debounced search, expandable **Practice Progress** summary panel, and clear `Practice Only` distinction. |
| `/exams/practice/[testId]` | `PracticeDetailView` | App shell | Practice test overview (questions, marks, duration/untimed, attempt limits), instructions, personal best score & attempt count, **Start Practice / Resume Attempt / Attempt Again** action, and **Attempt History** list with links to resume or review. |
| `/exams/practice/[testId]/attempts/[attemptId]` | `PracticeAttemptWorkspace` | Dedicated focus layout | Distraction-free practice attempt workspace reusing SP-12 components with timed countdown **or** untimed badge, serialized optimistic-version autosave, offline recovery, and immediate `PracticeCompletionView` upon finalization (showing score, percentage, correct/incorrect/unanswered, accuracy, time taken, and real improvement computed strictly from earlier backend attempts). |
| `/exams/practice/[testId]/attempts/[attemptId]/review` | `PracticeReviewView` | App shell | Completed practice answer review with `All / Correct / Incorrect / Unanswered` pill filters, split question rail, clear correct vs. wrong-selection styling, awarded marks, and backend-supplied explanations (never fabricated). |

## API Endpoints Integrated (SP-BE-15)

- `GET /v1/student/institutes/:instituteId/practice-tests`
- `GET /v1/student/institutes/:instituteId/practice-progress`
- `GET /v1/student/institutes/:instituteId/practice-tests/:examId/attempts`
- `POST /v1/student/institutes/:instituteId/practice-tests/:examId/attempts`
- `GET /v1/student/institutes/:instituteId/practice-tests/:examId/attempts/:attemptId`
- `PUT /v1/student/institutes/:instituteId/practice-tests/:examId/attempts/:attemptId/answers/:questionId`
- `POST /v1/student/institutes/:instituteId/practice-tests/:examId/attempts/:attemptId/submit`
- `GET /v1/student/institutes/:instituteId/practice-tests/:examId/attempts/:attemptId/review`

## Isolation & Honesty Notes

- Practice query keys live under `["student", "institute-scoped", authId, instituteId, "practice", ...]` — fully isolated from competitive `exams` keys and purged on institute switches/logout.
- Active practice attempt schemas strip private keys (`correct`, `correct_option_ids`, `explanation`, `solution`, `answer_key`, `is_correct`) until the attempt is completed and reviewed through `/review`.
- `GET /practice-tests` does not support a `course_id` filter in SP-BE-15, so filtering uses backend-supported `subject_id`, `status`, and `search`.
- Improvement banners on `PracticeCompletionView` are computed strictly from earlier completed attempts returned by `GET .../practice-tests/:examId/attempts` — never fabricated when no prior attempt exists.
- No backend files were modified.
