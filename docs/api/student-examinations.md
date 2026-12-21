# Examinations, Attempts & Results

**Backend source:** Student routes on `studentconnect-backend` `dev` at `2e40330`.

All institute routes require the student bearer token, selected `:instituteId`, and `academic.enabled`. Roster and eligible enrollment checks are server-side. Do not send a student ID. Unpublished/draft exams and other students' attempts/results are not exposed. API errors use `{error:{code,message}}`.

## Examination discovery

| Method and route | Query | Response |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/exams` | Optional `type`, `purpose`, `exam_type`, `course_id`, `subject_id`, `batch_id`, `status`, `from_date`, `to_date`, `search`; `limit` 1–100 (default 50), `offset` ≥0 (default 0) | [`StudentExamListResponse`](./student-examinations.md#request-and-response-types). Exam types/purpose reflect persisted backend enums; status is derived as upcoming/available/in_progress/completed/missed/cancelled. Time boundaries use institute timezone. |
| `GET /v1/student/institutes/:instituteId/exams/:examId` | UUID path | `{data:{exam:StudentExam}}`; schedule, duration, marks, rules, papers, attempt and participation summaries. Questions, answer keys and private question bank content are excluded. |

Date filters are validated `YYYY-MM-DD` and ordered. Search is trimmed, max 100 characters. UUID filters are validated. The API does not start attempts, generate snapshots, or modify examination records. Practice discovery has its own API in [student-practice-tests.md](./student-practice-tests.md).

## Competitive examination attempt lifecycle

These are online competitive exam routes, not practice routes.

| Method and route | Request | Response and rules |
| --- | --- | --- |
| `POST /v1/student/institutes/:instituteId/exams/:examId/attempts` | Optional strict JSON `{ "enrollment_id":"<uuid>" }` | [`CompetitiveAttemptResponse`](./student-examinations.md#request-and-response-types). Starts or resumes the authenticated student's eligible attempt. If several enrollments are eligible, specify one. Enforces roster, availability, configured attempt limit and server deadline. |
| `GET /v1/student/institutes/:instituteId/exams/:examId/attempts/:attemptId` | UUID paths | [`CompetitiveAttemptResponse`](./student-examinations.md#request-and-response-types); own attempt and immutable ordered question snapshot. Correct answers/explanations are withheld during active attempt. |
| `PUT /v1/student/institutes/:instituteId/exams/:examId/attempts/:attemptId/answers/:questionId` | `{ "expected_version":0, "selected_option_ids":["<uuid>"], "marked_for_review":false }`; version integer ≥0, max 10 option UUIDs | Saves one answer using optimistic version checks. A stale version is a conflict. Only active owned attempt questions/options are accepted. |
| `POST /v1/student/institutes/:instituteId/exams/:examId/attempts/:attemptId/submit` | No body | Finalizes the owned attempt and returns its state/result according to competitive result visibility. Finalized attempts cannot be edited. |
| `GET /v1/student/institutes/:instituteId/exams/:examId/attempts/:attemptId/review` | UUID paths | Answer review only after completion and when exam closure/publication policy permits; immutable snapshot, selected answers and any then-visible correct answers/explanations. |

Exam cancellation does not terminate a started attempt before its persisted deadline. Common errors include validation/auth/context errors, `404 STUDENT_EXAM_NOT_FOUND` or `STUDENT_ATTEMPT_NOT_FOUND`, `403` eligibility/review denials, and `409` attempt limit, unavailable exam, stale answer or invalid lifecycle state. Direct student-token database writes are denied; attempt changes use guarded backend RPCs.

## Official examination results

| Method and route | Query | Response |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/exam-results` | Optional `course_id`, `subject_id` UUID, `exam_type` (trimmed 1–80), ordered `from_date`/`to_date`; `limit` 1–100 (default 50), `offset` ≥0 | [`ExamResultsListResponse`](./student-examinations.md#request-and-response-types). Offline results appear only after exam completion and official publication. Competitive individual scores appear only when existing result visibility permits. |
| `GET /v1/student/institutes/:instituteId/exam-results/:examId` | UUID path | [`ExamResultDetailResponse`](./student-examinations.md#request-and-response-types) with own enrollment results, papers and visible attempt summary. |

Marks and pass/fail calculations reuse the backend result calculator. `grade` may be `null` where no configured grading scale applies. Practice scores remain in the practice history/progress APIs and are not official results. Corrected results reflect authoritative records. Unpublished or withdrawn offline results are not returned.

## Answer visibility

Competitive review is separate from result discovery. It requires an owned finalized attempt and the persisted answer visibility policy to allow review; correct answers and explanations are not disclosed before the exam is closed or otherwise approved for review. Snapshot data is used instead of current question bank content. Public discovery and details never expose answer keys, unreleased questions, other students' scores, or administration fields.

## Request and response types

The following shapes describe the mounted backend contract for this API group. Dates are serialized strings; fields may be nullable or lifecycle-dependent as shown.

```ts
export type Course = { id: UUID; code: string; name: string };
export type Batch = { id: UUID; code: string; name: string; course_id: UUID; branch_id: UUID | null };

export type StudentExam = {
  id: UUID; name: string; description: string | null; exam_type: string;
  examination_type: "offline" | "online_competitive";
  purpose: "official" | "competitive" | "practice"; delivery_mode: "offline" | "online";
  status: string;
  availability_status: "upcoming" | "available" | "in_progress" | "completed" | "missed" | "cancelled";
  start_date: ISODate; end_date: ISODate; scheduled_start_at: ISODateTime | null;
  scheduled_end_at: ISODateTime | null; duration_minutes: number | null;
  maximum_marks: number; total_questions: number | null;
  marking: { positive_marks: number | null; negative_marks: number | null };
  submission_requirements: string; courses: Array<Pick<Course, "id" | "code" | "name">>; batches: Batch[];
  subjects: Array<{ id: UUID; code: string | null; name: string }>;
  papers: Array<{ id: UUID; title: string; subject_id: UUID | null; subject: { id: UUID; code: string | null; name: string } | null; starts_at: ISODateTime | null; ends_at: ISODateTime | null; duration_minutes: number | null; maximum_marks: number; instructions: string | null }>;
  participant_count: number; participation_status: string;
  participation: Array<{ enrollment_id: UUID; course_id: UUID | null; batch_id: UUID | null; status: string; papers: Array<{ exam_subject_id: UUID; attendance_status: string }> }>;
  attempt_availability: { available: boolean; status: string; attempts_used: number; attempts_remaining: number | null; maximum_attempts_per_enrollment: number | null };
  result: { published: boolean; published_at: ISODateTime | null };
};

export type StudentExamListResponse = PaginatedApiResponse<{ exams: StudentExam[] }>;

export type CompetitiveAttemptResponse = ApiResponse<{
  attempt: {
    id: UUID; exam_id: UUID; enrollment_id: UUID; attempt_number: number;
    status: string; started_at: ISODateTime; deadline_at: ISODateTime | null;
    remaining_seconds: number;
    progress: { total_questions: number; answered_questions: number; marked_for_review: number };
    result?: { obtained_marks: number | null; maximum_marks: number | null; percentage: number | null; correct_answers: number | null; incorrect_answers: number | null; unanswered_questions: number | null; submitted_at: ISODateTime | null; evaluated_at: ISODateTime | null };
  };
  exam: { id: UUID; name: string };
  questions: Array<{
    id: UUID; order: number; paper_id: UUID; type: string; content: JsonObject;
    options: Array<{ id: UUID; content: JsonObject }>;
    marks: number; answer: { selected_option_ids: UUID[]; marked_for_review: boolean; version: number; saved_at: ISODateTime } | null;
    correct_option_ids?: UUID[]; explanation?: JsonObject | null; negative_marks?: number;
  }>;
}>;

export type SaveExamAnswerRequest = {
  expected_version: number; selected_option_ids?: UUID[]; marked_for_review?: boolean;
};
```

Competitive result/review routes may return visibility-dependent fields. Do not make optional `result`, `correct_option_ids`, or `explanation` required in client types.

## Practice attempts and progress

```ts
export type UUID = string;
export type ISODate = string;
export type ISODateTime = string;
export type Money = string;
export type JsonObject = Record<string, unknown>;
export type ApiResponse<T> = { data: T };
export type PaginatedApiResponse<T> = { data: T; pagination: { total: number; limit: number; offset: number } };


export type OfficialExamResult = {
  id: string; exam_id: UUID; enrollment_id: UUID; attempt_id?: UUID; attempt_number?: number;
  title: string; examination_type: "offline" | "online_competitive"; exam_type: string;
  course_id: UUID | null; course: Course | null; batch: Batch | null; subject_id: UUID | null;
  examination_date: ISODate | ISODateTime; obtained_marks: number | null; maximum_marks: number | null;
  percentage: number | null; grade: string | null; result_status: string | null;
  publication_status: string; published_at: ISODateTime | null;
  papers?: Array<{ subject_id: UUID | null; title: string; obtained_marks: number | null; maximum_marks: number | null; outcome: string }>;
};

export type ExamResultsListResponse = PaginatedApiResponse<{ results: OfficialExamResult[] }>;

export type ExamResultDetailResponse = ApiResponse<{
  examination: { id: UUID; title: string; exam_type: string; examination_date: ISODate };
  results: Array<{
    enrollment_id: UUID; attempt_id?: UUID; attempt_number?: number;
    course_id: UUID | null; course: Pick<Course, "id" | "code" | "name"> | null; batch: Batch | null;
    obtained_marks: number | null; maximum_marks: number | null; percentage: number | null;
    grade: string | null; result_status: string | null; publication_status: string;
    published_at: ISODateTime | null;
    attempt_summary?: { status: string; started_at: ISODateTime; deadline_at: ISODateTime | null;
      submitted_at: ISODateTime | null; evaluated_at: ISODateTime | null; total_questions: number;
      attempted_questions: number; correct_answers: number; incorrect_answers: number; unanswered_questions: number };
    papers: Array<{ subject_id: UUID | null; title: string; obtained_marks: number | null; maximum_marks: number | null; outcome: string }>;
  }>;
}>;
```
