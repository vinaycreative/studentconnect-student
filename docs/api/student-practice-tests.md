# Practice Tests, Answer Review & Online Competitive Examinations

- **Module 11 — Practice tests & answer review:** `PARTIAL` (4 read-only student endpoints mounted)
- **Module 10 — Online competitive exams & attempt management:** `MISSING` (schema + CRM config only)

**Backend Source:**
- `src/modules/academic/exam-attempts/student-practice.routes.ts`
- `src/modules/academic/exam-attempts/visibility.ts`
- `src/modules/academic/exam-attempts/evaluation.ts`
- `src/modules/academic/exam-attempts/exam-configuration.routes.ts` (CRM-only)
- `supabase/migrations/20261217200000_be16_online_exam_attempts.sql`
- `supabase/migrations/20261217200001_be16_exam_question_publishing.sql`
- `supabase/migrations/20261217200002_be16_exam_configuration_rpc.sql`

---

## Visibility Rules (`visibility.ts`)

Both result scores and answer keys are gated server-side by the exam's configured policy and whether the attempt is completed (`status` in `['evaluated', 'expired']`).

An exam is considered **closed** when `exam.status === 'completed'` OR `Date.parse(exam.availability_ends_at) <= now`.

| Policy Field | Values | Rule |
|---|---|---|
| `result_visibility` | `immediate_score` | Visible once attempt is completed |
| | `after_closing` | Visible once attempt is completed **and** exam is closed |
| | `after_publication` | Visible once attempt is completed **and** `exam.results_published_at` is non-null (**Note:** no practice publication workflow exists today, so practice exams with `after_publication` keep scores permanently `null`) |
| `answer_visibility` | `after_submission` | Visible once attempt is completed |
| | `after_closing` | Visible once attempt is completed **and** exam is closed |
| | `after_publication` | Visible once attempt is completed **and** `exam.results_published_at` is non-null |
| | `never` | Never visible |

---

## Practice Tests & Answer Review (`PARTIAL`)

All 4 endpoints are mounted under `/v1/student`, require `requireStudentAuth`, validate `:instituteId` (and `:examId` / `:attemptId`) as UUIDs, resolve the active `students` row via `adminDb()` using `(auth_id, institute_id, status='active')`, and do **not** accept a caller-supplied `student_id`.

### 1. List Eligible Practice Tests

`GET /v1/student/institutes/:instituteId/practice-tests`

- **Auth:** `requireStudentAuth`
- **Authorization:** Active student profile in `:instituteId`, active/on-hold enrollment (`student_enrollments.status IN ('active', 'on_hold')`), roster row in `academic_student_exam_results`, `academic_exams` with `purpose = 'practice'`, `delivery_mode = 'online'`, `status IN ('scheduled', 'in_progress')`, and `availability_ends_at > now`.
- **Query Parameters (strict Zod schema):**

| Param | Type | Default | Constraints |
|---|---|---|---|
| `subject_id` | UUID | — | Optional filter on `academic_exam_subjects.subject_id` |
| `search` | string | — | Trimmed, max `100` chars; case-insensitive substring match on `name` |
| `status` | enum | — | `available` \| `in_progress` \| `completed` \| `unattempted` (`available` aliases `unattempted`) |
| `limit` | int | `20` | `1..100` |
| `offset` | int | `0` | `>= 0` |

- **Response (`200`):**
  ```json
  {
    "data": {
      "practice_tests": [
        {
          "id": "uuid",
          "name": "string",
          "description": "string | null",
          "subjects": [{ "id": "uuid", "title": "string" }],
          "total_questions": 20,
          "maximum_marks": 80,
          "duration_minutes": 30,
          "availability_starts_at": "iso-datetime | null",
          "availability_ends_at": "iso-datetime | null",
          "attempt_limit": 3,
          "remaining_attempts": 2,
          "attempt_count": 1,
          "personal_best_percentage": 75.5,
          "latest_attempt_percentage": 75.5,
          "status": "unattempted | in_progress | completed",
          "eligible_enrollment_count": 1
        }
      ]
    },
    "pagination": { "total": 1, "limit": 20, "offset": 0 }
  }
  ```
  - `attempt_limit` and `remaining_attempts` are `null` when `academic_exams.max_attempts === 0` (unlimited).
  - `personal_best_percentage` and `latest_attempt_percentage` are `null` when no completed attempt has visible results.
  - `total_questions` is computed from `academic_exam_question_snapshots` for the returned page only.
  - No answer keys are returned.
- **Errors:** `400 VALIDATION_ERROR`, `401` (auth errors), `404 STUDENT_PROFILE_NOT_FOUND`, `500 STUDENT_LOOKUP_FAILED`, `500 PRACTICE_DISCOVERY_FAILED`.

### 2. Practice Progress Summary

`GET /v1/student/institutes/:instituteId/practice-progress`

- **Auth:** `requireStudentAuth`
- **Query Parameters:** None.
- **Aggregation Rules:** Pages through **all** practice attempts for the student in batches of 1000 (`academic_exams.purpose = 'practice'`, ordered by `created_at DESC`). Only completed attempts (`evaluated` | `expired`) with `isResultVisible(...) === true` contribute to score/accuracy metrics.
  - `accuracy_percentage = correct / (correct + incorrect) * 100` (2 decimals), or `null` if denominator is `0`.
  - `average_percentage` is mean of visible completed attempt percentages (2 decimals), or `null` if empty.
  - `recent_attempts` is capped at `20` items; score/answer count fields are masked to `null` when result visibility is not yet open.
- **Response (`200`):**
  ```json
  {
    "data": {
      "practice_test_count": 4,
      "attempt_count": 6,
      "completed_attempt_count": 5,
      "average_percentage": 72.5,
      "accuracy_percentage": 81.25,
      "correct": 65,
      "incorrect": 15,
      "unanswered": 10,
      "recent_attempts": [
        {
          "exam_id": "uuid",
          "status": "evaluated",
          "obtained_marks": 28,
          "maximum_marks": 40,
          "correct_answers": 7,
          "incorrect_answers": 1,
          "unanswered_questions": 2,
          "percentage": 70,
          "submitted_at": "iso-datetime | null",
          "created_at": "iso-datetime",
          "academic_exams": {
            "name": "string",
            "purpose": "practice",
            "result_visibility": "immediate_score",
            "availability_ends_at": "iso-datetime | null",
            "results_published_at": "iso-datetime | null",
            "status": "scheduled"
          }
        }
      ]
    }
  }
  ```
- **Errors:** `400 VALIDATION_ERROR`, `401`, `404 STUDENT_PROFILE_NOT_FOUND`, `500 STUDENT_LOOKUP_FAILED`, `500 PRACTICE_PROGRESS_FAILED`.

### 3. Practice Test Attempt History

`GET /v1/student/institutes/:instituteId/practice-tests/:examId/attempts`

- **Auth:** `requireStudentAuth`
- **Authorization:** Verifies `exam.purpose === 'practice'` and `exam.delivery_mode === 'online'`; filters attempts by `(institute_id, exam_id, student_id)`. Ordered by `attempt_number DESC`.
- **Response (`200`):**
  ```json
  {
    "data": {
      "exam": { "id": "uuid", "name": "string" },
      "attempts": [
        {
          "id": "uuid",
          "attempt_number": 1,
          "status": "in_progress | submitted | expired | evaluated | invalidated",
          "started_at": "iso-datetime",
          "deadline_at": "iso-datetime | null",
          "submitted_at": "iso-datetime | null",
          "evaluated_at": "iso-datetime | null",
          "total_questions": 10,
          "attempted_questions": 9,
          "correct_answers": 7,
          "incorrect_answers": 2,
          "unanswered_questions": 1,
          "maximum_marks": 40,
          "positive_marks": 28,
          "negative_marks": 2,
          "obtained_marks": 26,
          "percentage": 65
        }
      ]
    }
  }
  ```
  - When `isResultVisible(...)` is `false`, `attempted_questions`, `correct_answers`, `incorrect_answers`, `unanswered_questions`, `maximum_marks`, `positive_marks`, `negative_marks`, `obtained_marks`, and `percentage` are all masked to `null`.
- **Errors:** `400 VALIDATION_ERROR`, `401`, `404 STUDENT_PROFILE_NOT_FOUND`, `404 PRACTICE_TEST_NOT_FOUND`, `500 PRACTICE_HISTORY_FAILED`.

### 4. Practice Attempt Answer Review

`GET /v1/student/institutes/:instituteId/practice-tests/:examId/attempts/:attemptId/review`

- **Auth:** `requireStudentAuth`
- **Authorization:** Attempt must belong to the student in `:instituteId` and `:examId`, with `status IN ('evaluated', 'expired')`. Exam must have `purpose = 'practice'`. **Both** `isResultVisible(...)` and `areAnswersVisible(...)` must return `true`.
- **Response (`200`):**
  ```json
  {
    "data": {
      "exam": { "id": "uuid", "name": "string" },
      "attempt": {
        "id": "uuid",
        "status": "evaluated",
        "total_questions": 10,
        "attempted_questions": 9,
        "correct_answers": 7,
        "incorrect_answers": 2,
        "unanswered_questions": 1,
        "maximum_marks": 40,
        "obtained_marks": 26,
        "percentage": 65,
        "started_at": "iso-datetime",
        "submitted_at": "iso-datetime | null"
      },
      "result": { "...": "identical duplicate of attempt" },
      "questions": [
        {
          "question_id": "uuid",
          "exam_subject_id": "uuid",
          "question_order": 0,
          "question_type": "single_choice | multiple_choice",
          "content": {},
          "options": [],
          "correct_option_ids": ["uuid"],
          "explanation": {},
          "marks": 4,
          "negative_marks": 1,
          "answer": {
            "question_snapshot_id": "uuid",
            "selected_option_ids": ["uuid"],
            "evaluation_status": "correct | incorrect | unanswered | null",
            "awarded_marks": 4,
            "marked_for_review": false
          }
        }
      ]
    }
  }
  ```
  - `answer` is `null` if no row exists in `academic_exam_attempt_answers` for that question snapshot.
- **Errors:** `400 VALIDATION_ERROR`, `401`, `403 PRACTICE_REVIEW_NOT_AVAILABLE`, `404 STUDENT_PROFILE_NOT_FOUND`, `404 PRACTICE_ATTEMPT_NOT_FOUND`, `404 PRACTICE_TEST_NOT_FOUND`, `500 PRACTICE_REVIEW_FAILED`.

### Known Practice Gaps & Quirks

1. **No write APIs:** No endpoint or RPC exists to start, resume, save answers, or submit a practice attempt.
2. **Closed tests vanish from discovery:** `GET .../practice-tests` requires `status IN ('scheduled', 'in_progress')` and `availability_ends_at > now`, so completed/expired tests only appear in `practice-progress` and `.../attempts`.
3. **`status=available` excludes `in_progress`:** Filter aliases `available` solely to `unattempted`.
4. **`remaining_attempts` counts all rows:** `examAttempts.length` counts `in_progress` and `invalidated` attempts too.
5. **Duplicate payload key:** `review` returns identical objects for `attempt` and `result`.
6. **Question reuse risk:** Disclosing answers in practice review does not block the same `academic_questions` version from being attached to a competitive exam.
7. **Unverified:** Zero authenticated integration tests.

---

## Online Competitive Examinations & Attempt Management (`MISSING`)

### What Exists (Non-Student)

- **Schema:** `academic_questions`, `academic_exam_question_snapshots`, `academic_exam_question_links`, `academic_exam_attempts`, `academic_exam_attempt_answers` (student RLS allows `SELECT` only on own attempts/answers — no direct write policies).
- **CRM Routes (`/v1/institutes/:instituteId/*`, require `academic.exams.manage` or `read`):**
  - `GET /academic-questions`, `POST /academic-questions`
  - `PUT /academic-exams/:examId/configuration`
  - `PUT /academic-exams/:examId/papers/:paperId/questions`
  - `POST /academic-exams/:examId/publish-online`
  - `GET /academic-exams/:examId/question-analytics?attempts=all|first|latest`
- **Shared Logic:** `evaluateExam` (`evaluation.ts`) — single/multiple choice exact match, positive/negative marks, subject breakdown (currently allows negative totals).

### What Is Missing (Blocked by BE-15 & BE-20)

- Student online competitive exam discovery & detail endpoints.
- Transactional student attempt RPCs & APIs: start / resume (idempotent), fetch shuffled question snapshot payload (without `correct_option_ids` or `explanation`), versioned save answer / mark for review, and submit / evaluate.
- Scheduled/restart-safe expiry worker for attempts passing `deadline_at`.
- Integration of evaluated online competitive attempts into official `academic_student_exam_results` (required before official reports, rankings, rewards, and achievements can use online competitive exams).
- Authorized competitive reattempt / invalidation flow.
- Load & concurrency verification.
- Approval of open BE-15 product decisions (duration/attempt limits, release defaults, negative total clamping vs preservation, cancellation/reschedule policy, tied-reward semantics, disclosed question reuse prevention, question image storage, reminders, and load targets).
