# Practice Tests & Progress

**Backend source:** `studentconnect-backend` `dev` at `2e40330` (SP-BE-15 lifecycle completion included).

All routes require a student bearer token, institute context, active Student Portal access, and `academic.enabled`. The backend resolves the student from the authenticated account and selected institute. UUID path and query values are validated; private records are scoped to that student, institute, exam, and eligible enrollment. Success responses use `{data:...}`; discovery/history use a top-level `pagination` object. Errors use `{error:{code,message}}`.

## Discovery and progress

| Method and route | Query | Contract |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/practice-tests` | `subject_id` UUID; `search` trimmed ≤100; `status` = `available\|in_progress\|completed\|unattempted`; `limit` 1–100 (default 20); `offset` ≥0 (default 0) | [`PracticeTestListResponse`](./student-practice-tests.md#request-and-response-types). Only eligible online practice exams in scheduled/in-progress state and within availability are listed. Includes exam configuration, attempt counts, remaining attempts, best/latest visible percentage. Unlimited configured attempts use `null` for attempt limit and remaining attempts. |
| `GET /v1/student/institutes/:instituteId/practice-progress` | None | [`PracticeProgressResponse`](./student-practice-tests.md#request-and-response-types). Only visible completed results contribute to scores. Recent attempts are bounded; hidden metrics are null. |
| `GET /v1/student/institutes/:instituteId/practice-tests/:examId/attempts` | UUID paths | [`PracticeAttemptHistoryResponse`](./student-practice-tests.md#request-and-response-types), newest attempt number first. Score and answer metrics are masked until visibility permits. |

`status=available` aliases `unattempted`. Practice data is separate from official examination results, rankings, rewards, and formal grades.

## Attempt lifecycle

| Method and route | Request | Contract |
| --- | --- | --- |
| `POST /v1/student/institutes/:instituteId/practice-tests/:examId/attempts` | Optional strict JSON `{ "enrollment_id":"<uuid>" }` | [`PracticeAttemptResponse`](./student-practice-tests.md#request-and-response-types). Starts or resumes the student's active attempt. If multiple enrollments are eligible, `enrollment_id` is required. |
| `GET /v1/student/institutes/:instituteId/practice-tests/:examId/attempts/:attemptId` | UUID paths | [`PracticeAttemptResponse`](./student-practice-tests.md#request-and-response-types); owned attempt, saved answers and stable question/option order. Answer keys appear only after completion. |
| `PUT /v1/student/institutes/:instituteId/practice-tests/:examId/attempts/:attemptId/answers/:questionId` | Strict JSON: `expected_version` integer ≥0; `selected_option_ids` UUID array max 10 (default `[]`); `marked_for_review` boolean (default false) | [`PracticeAnswerSaveResponse`](./student-practice-tests.md#request-and-response-types). Stale version returns `409 PRACTICE_ANSWER_VERSION_CONFLICT`; expired/nonactive attempt, invalid question/options, and ownership errors are rejected. |
| `POST /v1/student/institutes/:instituteId/practice-tests/:examId/attempts/:attemptId/submit` | No body | [`PracticeAttemptSubmitResponse`](./student-practice-tests.md#request-and-response-types). Finalizes/scores the owned active attempt; immediate practice feedback is available after completion. |
| `GET /v1/student/institutes/:instituteId/practice-tests/:examId/attempts/:attemptId/review` | UUID paths | [`PracticeReviewResponse`](./student-practice-tests.md#request-and-response-types); immutable question snapshot content/options, selected/correct options, explanation and marks after permitted completion. |

Attempt rows have independent answers and scores. Students can start subsequent attempts while configured limits and exam availability permit. Finalized attempts are immutable. Cancellation or closure follows the persisted lifecycle and stored attempt deadline rules. No student-token direct database writes are supported; the backend uses guarded RPCs for start, answer save, and finalization.

Common lifecycle errors include `400 VALIDATION_ERROR`, `401`, `403 PRACTICE_NOT_ELIGIBLE`, `404 PRACTICE_TEST_NOT_FOUND` / `PRACTICE_ATTEMPT_NOT_FOUND`, and `409 PRACTICE_ATTEMPT_LIMIT_REACHED`, `PRACTICE_TEST_NOT_AVAILABLE`, `PRACTICE_ATTEMPT_NOT_ACTIVE`, `PRACTICE_ATTEMPT_EXPIRED`, or `PRACTICE_ANSWER_VERSION_CONFLICT`. Internal module failures use `500` module-specific codes.

## Readiness

The prior SP-BE-21 blocker (“practice attempt write APIs missing”) is resolved in backend `dev`. The registered HTTP journey is discovery → start/resume → question delivery → answer save → resume → submit/score → review → retry → progress. Backend integration coverage exercises independent attempts, limits, ownership, authorization, invalid transitions, and verifies practice attempts do not create official results, rankings, rewards, or grades.

## Request and response types

The following shapes describe the mounted backend contract for this API group. Dates are serialized strings; fields may be nullable or lifecycle-dependent as shown.

```ts
export type PracticeStartRequest = { enrollment_id?: UUID };

export type PracticeAnswerRequest = { expected_version: number; selected_option_ids?: UUID[]; marked_for_review?: boolean };

export type PracticeTest = {
  id: UUID; name: string; description: string | null;
  subjects: Array<{ id: UUID; title: string }>;
  total_questions: number; maximum_marks: number; duration_minutes: number | null;
  availability_starts_at: ISODateTime | null; availability_ends_at: ISODateTime | null;
  attempt_limit: number | null; remaining_attempts: number | null; attempt_count: number;
  personal_best_percentage: number | null; latest_attempt_percentage: number | null;
  status: "in_progress" | "completed" | "unattempted"; eligible_enrollment_count: number;
};

export type PracticeTestListResponse = PaginatedApiResponse<{ practice_tests: PracticeTest[] }>;

export type PracticeAttemptResponse = ApiResponse<{
  attempt: {
    id: UUID; exam_id: UUID; enrollment_id: UUID; attempt_number: number;
    status: string; started_at: ISODateTime; deadline_at: ISODateTime | null;
    remaining_seconds: number;
    progress: { total_questions: number; answered_questions: number; marked_for_review: number };
    result?: { obtained_marks: number | null; maximum_marks: number | null; percentage: number | null;
      correct_answers: number | null; incorrect_answers: number | null; unanswered_questions: number | null;
      submitted_at: ISODateTime | null; evaluated_at: ISODateTime | null };
  };
  exam: { id: UUID; name: string };
  questions: Array<{
    id: UUID; order: number; paper_id: UUID; type: string; content: JsonObject;
    options: Array<{ id: UUID; content: JsonObject }>;
    marks: number; negative_marks?: number;
    answer: { selected_option_ids: UUID[]; marked_for_review: boolean; version: number; saved_at: ISODateTime; awarded_marks?: number | null; evaluation_status?: string | null } | null;
    correct_option_ids?: UUID[]; explanation?: JsonObject | null;
  }>;
}>;

export type PracticeProgressResponse = ApiResponse<{
  practice_test_count: number; attempt_count: number; completed_attempt_count: number;
  average_percentage: number | null; accuracy_percentage: number | null;
  correct: number | null; incorrect: number | null; unanswered: number | null;
  recent_attempts: Array<{
    exam_id: UUID; status: string; obtained_marks: number | null; maximum_marks: number | null;
    correct_answers: number | null; incorrect_answers: number | null; unanswered_questions: number | null;
    percentage: number | null; submitted_at: ISODateTime | null; created_at: ISODateTime;
    academic_exams: { name: string; purpose: "practice"; result_visibility: string; availability_ends_at: ISODateTime | null; results_published_at: ISODateTime | null; status: string };
  }>;
}>;

export type PracticeAttemptHistoryResponse = ApiResponse<{
  exam: { id: UUID; name: string };
  attempts: Array<{
    id: UUID; attempt_number: number; status: string; started_at: ISODateTime;
    deadline_at: ISODateTime | null; submitted_at: ISODateTime | null; evaluated_at: ISODateTime | null;
    total_questions: number; attempted_questions: number | null; correct_answers: number | null;
    incorrect_answers: number | null; unanswered_questions: number | null;
    maximum_marks: number | null; positive_marks: number | null; negative_marks: number | null;
    obtained_marks: number | null; percentage: number | null;
  }>;
}>;

export type PracticeAnswerSaveResponse = ApiResponse<{ outcome: string; current_version?: number }>;

export type PracticeAttemptSubmitResponse = ApiResponse<PracticeAttemptResponse["data"]> & { finalization: JsonObject };

export type PracticeReviewAttempt = { id: UUID; status: "evaluated" | "expired"; total_questions: number; attempted_questions: number;
  correct_answers: number; incorrect_answers: number; unanswered_questions: number; maximum_marks: number;
  obtained_marks: number; percentage: number; started_at: ISODateTime; submitted_at: ISODateTime | null };

export type PracticeReviewResponse = ApiResponse<{
  exam: { id: UUID; name: string };
  attempt: PracticeReviewAttempt;
  result: PracticeReviewAttempt;
  questions: Array<{ question_id: UUID; exam_subject_id: UUID; question_order: number; question_type: string;
    content: JsonObject; options: Array<{ id: UUID; content: JsonObject }>;
    correct_option_ids: UUID[]; explanation: JsonObject | null; marks: number; negative_marks: number;
    answer: { question_snapshot_id: UUID; selected_option_ids: UUID[]; evaluation_status: string | null;
      awarded_marks: number | null; marked_for_review: boolean } | null }>;
}>;
```

Practice history and review have route-specific projections in [student-practice-tests.md](./student-practice-tests.md). Scores and answer fields are nullable/omitted until allowed by practice lifecycle and visibility rules.

## Results, rankings, achievements and notifications

```ts
export type UUID = string;
export type ISODate = string;
export type ISODateTime = string;
export type Money = string;
export type JsonObject = Record<string, unknown>;
export type ApiResponse<T> = { data: T };
export type PaginatedApiResponse<T> = { data: T; pagination: { total: number; limit: number; offset: number } };

```
