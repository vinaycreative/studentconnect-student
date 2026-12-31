# Institute-Scoped Student APIs

**Backend source:** `studentconnect-backend` `dev` at merge `2e40330` (SP-BE-01 through SP-BE-21, including the SP-BE-15 practice lifecycle completion). Contracts below are mounted Student Portal routes, not CRM routes.

## Shared access rules

All private routes require `Authorization: Bearer <student_access_jwt>`. Institute-scoped paths select the institute using `:instituteId`; the backend resolves the student profile from the authenticated identity and that institute. Do not send a student ID to choose the identity. Active institutes with active student membership and `access_mode=full` allow authorized reads and mutations. If an institute subscription expires, `access_mode=read_only`: authorized student reads remain available, while subscription-guarded mutations return `403 SUBSCRIPTION_READ_ONLY`. `PATCH /v1/student/institutes/:instituteId/communication-preferences` remains allowed as a self-service preference exception. Denied access, inactive institutes, restricted memberships, and missing route entitlements have distinct error codes; do not interpret every `403` as subscription expiry. Academic routes additionally require `academic.enabled`; financial routes require `fees.enabled`. Errors use `{ "error": { "code": "...", "message": "..." } }`; successful responses use `{ "data": ... }`, usually with top-level `pagination` when paginated. See [authentication and institute context](./student-auth-and-context.md#institute-discovery-and-context) for the exact access-state response fields and errors.

Invalid UUIDs/query/body values return `400 VALIDATION_ERROR`. Authentication failures return `401`; restricted membership, inactive institute, subscription, Student Portal, academic, and fee entitlement failures return their corresponding `403` context errors. Missing or unauthorized record IDs generally return `404` to avoid confirming another student's records. Unexpected lookup failures return `500` module-specific codes.

## Context, profile, digital ID, dashboard

| Method and route | Access | Query/body | Response and rules |
| --- | --- | --- | --- |
| `GET /v1/student/institutes` | Student bearer; identity-wide discovery | None | `{data:{institutes:[{institute_id,institute_name,logo_url,student_id,student_code,membership_status,portal_access_eligible,access_mode,restriction_reason}]}}`. Lists linked profiles, including restricted profiles; eligibility is true for both `full` and `read_only`. |
| `GET /v1/student/institutes/:instituteId/context` | Student bearer + selected institute context | UUID path | `{data:{institute,student,enrollments,entitlements,access_mode,restriction_reason}}`; includes branding, timezone, active/on-hold enrollments, current batch assignments and allow-listed portal entitlements. `access_mode` is `full` or `read_only` on a successful context response; denied access is returned as an error. |
| `GET /v1/student/institutes/:instituteId/profile` | Student bearer + institute context | UUID path | [`StudentProfileResponse`](./student-institute-apis.md#request-and-response-types); read-only allowlisted profile, guardian/education information, safe branding and represented branches. |
| `GET /v1/student/institutes/:instituteId/id-card` | Student bearer + institute context | UUID path | [`StudentIdCardResponse`](./student-institute-apis.md#request-and-response-types); active card only; `card:null` if missing. Revoked credentials are not returned. |
| `GET /v1/student/institutes/:instituteId/dashboard` | Student bearer + institute context; optional academic/fees sections independently require their module entitlements | UUID path | Bounded aggregate, described below. Disabled optional modules return `{enabled:false}` without blocking other authorized sections. Announcements report unavailable; no announcement records are fabricated. |

Dashboard response example (collections are bounded):

```json
{
  "data": {
    "institute": { "id": "<uuid>", "name": "Example Institute", "timezone": "Asia/Kolkata", "branding": {} },
    "student": { "id": "<uuid>", "student_code": "STU-001", "name": "Asha Rao", "photo_url": null },
    "enrollments": [],
    "academic": {
      "enabled": true,
      "schedule": { "today": "2026-12-21", "upcoming_through": "2027-01-04", "today_lectures": [], "upcoming_lectures": [] },
      "attendance": { "period": { "from_date": "2026-11-22", "to_date": "2026-12-21" }, "summary": { "attendance_percentage": null } },
      "assignments": { "pending": [], "contract": "/v1/student/institutes/:instituteId/academic-assignments" },
      "examinations": { "upcoming": [], "recent_results": [], "contracts": ["/v1/student/institutes/:instituteId/exams", "/v1/student/institutes/:instituteId/exam-results"] }
    },
    "finances": { "enabled": true, "summary": { "currency": "INR", "agreement_count": 0, "agreed_amount": "0.00", "effective_amount": "0.00", "paid_amount": "0.00", "outstanding_balance": "0.00", "overdue_amount": "0.00", "upcoming_installments": [], "overdue_installments": [], "next_due_date": null } },
    "notifications": { "recent": [], "unread_count": 0, "total_recent": 0 },
    "announcements": { "available": false, "items": [], "reason": "No institute announcement API or publication model is currently implemented." }
  }
}
```

Dashboard uses institute-local dates, effective enrollment/batch history, excludes cancelled upcoming lectures, applies publication/result visibility, selects notifications after institute and expiry filtering, and reuses authoritative finance calculations. It limits recent/upcoming collections. When a module entitlement is disabled, `academic` or `finances` returns `{enabled:false}` and restricted data is omitted. Use detailed endpoints below for filters and full records.

## Courses, batches, timetable, lectures and holidays

All routes require academic entitlement. Course/batch data is limited to the authenticated student's enrollment and batch assignment history; schedule dates use institute timezone.

| Method and route | Query | Response |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/courses` | None | [`CourseListResponse`](./student-institute-apis.md#request-and-response-types). |
| `GET /v1/student/institutes/:instituteId/courses/:courseId` | UUID paths | [`CourseDetailResponse`](./student-institute-apis.md#request-and-response-types); 404 when not enrolled. |
| `GET /v1/student/institutes/:instituteId/batches` | Optional `course_id` UUID | [`BatchListResponse`](./student-institute-apis.md#request-and-response-types). |
| `GET /v1/student/institutes/:instituteId/batches/:batchId` | UUID paths | [`BatchDetailResponse`](./student-institute-apis.md#request-and-response-types); own assigned batches only. |
| `GET /v1/student/institutes/:instituteId/timetables` | Required `from_date`, `to_date` (`YYYY-MM-DD`); optional `course_id`, `batch_id` UUIDs | [`TimetableResponse`](./student-institute-apis.md#request-and-response-types); recurring records only, no lecture generation. |
| `GET /v1/student/institutes/:instituteId/lectures` | Same required date range and optional course/batch filters | [`LectureListResponse`](./student-institute-apis.md#request-and-response-types); persisted occurrences with status/location/subject/faculty. |
| `GET /v1/student/institutes/:instituteId/holidays` | Optional `from_date`, `to_date`, `course_id` | [`HolidayListResponse`](./student-institute-apis.md#request-and-response-types); institute-wide and enrolled-branch holidays. |

Date ranges are inclusive and reject `from_date > to_date`. Current and historical batch assignment boundaries are respected. Reads never generate lectures or mutate academic data.

## Attendance

All attendance routes require `academic.enabled`. Date filters are optional inclusive `from_date`/`to_date`; if both are present, `from_date` must not exceed `to_date`. Dates use the institute timezone.

| Method and route | Additional query | Response |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/attendance-summary` | Optional `course_id` | [`AttendanceSummaryResponse`](./student-institute-apis.md#request-and-response-types); overall, daily, course and subject metrics. Present/late count attended; absent is missed; excused is excluded from the denominator. |
| `GET /v1/student/institutes/:instituteId/daily-attendance` | Optional `course_id`; `limit` 1–100 (default 50), `offset` ≥0 (default 0) | [`DailyAttendanceResponse`](./student-institute-apis.md#request-and-response-types); daily visit/check-in/out history remains distinct from lecture attendance. |
| `GET /v1/student/institutes/:instituteId/lecture-attendance` | Optional `course_id`, `batch_id`, `subject_id`; same pagination | [`LectureAttendanceResponse`](./student-institute-apis.md#request-and-response-types); respects effective enrollment/batch dates. Missing/upcoming marks are not converted to absences. |

Student projections omit staff notes, override details, actor IDs and audit events.

## Fees, installments, payments, receipts, adjustments and refunds

All routes require `fees.enabled`. Finance is read-only. Amounts use existing reconciliation and currency-specific agreements; multiple enrollments can have separate agreements.

| Method and route | Query | Response |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/fee-summary` | None | [`FeeSummaryResponse`](./student-institute-apis.md#request-and-response-types); overall and course/currency totals. |
| `GET /v1/student/institutes/:instituteId/fee-agreements` | `limit` 1–100 (default 50), `offset` ≥0 | `{data:{agreements:FeeAgreement[]},pagination:{total,limit,offset}}`; item shape is `FeeAgreementResponse.data.agreement`. |
| `GET /v1/student/institutes/:instituteId/fee-agreements/:agreementId` | UUID path | [`FeeAgreementResponse`](./student-institute-apis.md#request-and-response-types); owned agreement only. |
| `GET /v1/student/institutes/:instituteId/installments` | Optional `from_date`, `to_date`, `course_id`, `fee_agreement_id`, `status` (`upcoming`, `due_today`, `overdue`, `paid`, `partially_paid`, `unpaid`), pagination | [`InstallmentsResponse`](./student-institute-apis.md#request-and-response-types). |
| `GET /v1/student/institutes/:instituteId/payments` | Optional date/course/agreement, `status` (`pending`, `recorded`, `failed`, `voided`), pagination | [`PaymentsResponse`](./student-institute-apis.md#request-and-response-types). |
| `GET /v1/student/institutes/:instituteId/receipts` | Pagination | `{data:{receipts:Receipt[]},pagination:{total,limit,offset}}`; `Receipt` shape is `ReceiptResponse.data.receipt`. |
| `GET /v1/student/institutes/:instituteId/receipts/:receiptId` | UUID path | [`ReceiptResponse`](./student-institute-apis.md#request-and-response-types); owned receipt snapshot, including voided status. |
| `GET /v1/student/institutes/:instituteId/adjustments` | Optional date/course/agreement, pagination | [`AdjustmentsResponse`](./student-institute-apis.md#request-and-response-types). |
| `GET /v1/student/institutes/:instituteId/refunds` | Optional date/course/agreement, pagination | [`RefundsResponse`](./student-institute-apis.md#request-and-response-types). |

Date ranges must be ordered. Returned fields omit staff notes, payment credentials, transaction references and audit actor data. There is **no student receipt file-download or signed-URL endpoint**; do not construct public receipt URLs.

## Academic materials and private file access

Academic entitlement is required. Discovery only returns published materials matching the student's eligible active enrollment/effective batch audience. Results are deduplicated across matching targets.

| Method and route | Query | Response |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/academic-materials` | Optional `course_id`, `subject_id`, `batch_id`, `resource_type` (or alias `type`: `document`, `image`, `external_link`, `video_link`), `search` (≤200 chars), `limit` 1–100 (default 50), `offset` ≥0 | [`AcademicMaterialListResponse`](./student-institute-apis.md#request-and-response-types). Pagination is nested inside `data`. |
| `GET /v1/student/institutes/:instituteId/academic-materials/:materialId` | UUID paths | `{data:{material:AcademicMaterial}}`; see [AcademicMaterial type below](#materials-files-and-assignments). Unpublished/unavailable/unauthorized material returns 404. |
| `GET /v1/student/institutes/:instituteId/academic-files/:fileId/download` | Required query `type=material|assignment|submission` and `id=<parent-record-uuid>` | [`SignedAcademicFileResponse`](./student-institute-apis.md#request-and-response-types); verifies parent association and student audience/ownership before issuing a 60-second signed URL. |

Storage bucket `academic-private-files` is private. No permanent public URLs or privileged storage credentials are exposed. Legacy metadata without a stored object is unavailable. Signed URLs cannot be revoked before their 60-second expiry; request a fresh URL after expiry.

## Assignments and submissions

Academic entitlement is required. Discovery respects publication/audience and enrollment/batch history; only the student's submissions and feedback are included.

| Method and route | Query/body | Response and restrictions |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/academic-assignments` | Optional `course_id`, `subject_id`, `batch_id`, `submission_status` (`not_submitted`, `submitted`, `returned`, `evaluated`, `late`), `from_date`, `to_date`, pagination | `{data:{assignments:AcademicAssignment[]},pagination:{total,limit,offset}}`; see [AcademicMaterial type below](#materials-files-and-assignments). |
| `GET /v1/student/institutes/:instituteId/academic-assignments/:assignmentId` | UUID paths | `{data:{assignment:AcademicAssignment}}`; published eligible assignment only. |
| `GET /v1/student/institutes/:instituteId/academic-assignments/:assignmentId/submissions` | UUID paths | `{data:{submissions:AssignmentSubmissionSummary[]}}`; own enrollment submissions. |
| `GET /v1/student/institutes/:instituteId/academic-assignments/:assignmentId/submissions/:submissionId` | UUID paths | `{data:{submission:AssignmentSubmissionDetail}}`; ownership checked. |
| `POST /v1/student/institutes/:instituteId/academic-assignments/:assignmentId/submissions` | [`AssignmentCreateRequest`](./student-institute-apis.md#request-and-response-types): `{ "enrollment_id":"<uuid>", "submission_text":"...", "attachments":[{"file_id":"<uuid>","name":"answer.pdf"}] }`; text ≤20,000 chars, ≤20 attachments | `201` [AssignmentSubmissionCreateResponse](./student-institute-apis.md#request-and-response-types). Online/either assignments only. Late submission is accepted while assignment remains published and flagged `late`. Only returned work can be resubmitted; submitted/evaluated work is locked. No draft-save operation. |
| `PUT /v1/student/institutes/:instituteId/academic-assignments/:assignmentId/submission-files?enrollment_id=<uuid>` | Raw `application/octet-stream`, max 20 MiB; `x-file-name`, `x-file-mime-type` headers | `201` [AssignmentFileUploadResponse](./student-institute-apis.md#request-and-response-types). Only eligible assignment/enrollment and an unlocked submission; upload uses private SP-BE-10 validation/storage. |

## Academic performance

Requires student bearer, institute context and `academic.enabled`.

| Method and route | Query | Response |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/academic-performance` | Optional `course_id`, `from_date`, `to_date` | [`AcademicPerformanceResponse`](./student-institute-apis.md#request-and-response-types); overall and course-level attendance, assignment, official exam and separate practice trends. |
| `GET /v1/student/institutes/:instituteId/academic-performance/courses/:courseId` | UUID paths | [`CoursePerformanceResponse`](./student-institute-apis.md#request-and-response-types); own enrollment and effective batch history. |
| `GET /v1/student/institutes/:instituteId/academic-performance/subjects/:subjectId` | UUID paths | [`SubjectPerformanceResponse`](./student-institute-apis.md#request-and-response-types); only through the student's enrolled courses and their subject associations. |

Existing attendance, assignment, exam result and practice calculations are reused. No CRM `/academic-reports/*` route is a Student Portal contract.

## Request and response types

The following shapes describe the mounted backend contract for this API group. Dates are serialized strings; fields may be nullable or lifecycle-dependent as shown.

```ts
export type Branding = {
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  accent_color: string | null;
};

export type StudentProfile = {
  id: UUID;
  student_code: string;
  first_name: string;
  last_name: string;
  full_name: string;
  photo_url: string | null;
  status: string;
  date_of_birth: ISODate | null;
  gender: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  guardian_information: JsonObject | null;
  education_information: JsonObject | null;
};

export type StudentProfileResponse = ApiResponse<{
  profile: StudentProfile;
  institute: { id: UUID; name: string; branding: Branding };
  branches: Array<{ id: UUID; code: string; name: string; status: string }>;
}>;

export type StudentIdCardResponse = ApiResponse<{
  card: null | {
    id: UUID;
    card_token: string;
    source: string;
    status: "active";
    issued_at: ISODateTime;
    barcode_format: "code128";
    barcode_value: string;
  };
  student: { id: UUID; student_code: string; name: string; photo_url: string | null };
  institute: { id: UUID; name: string; branding: Branding };
}>;
```

The profile response deliberately excludes internal notes and audit fields. ID-card `card` is `null` if no active card is issued; revoked card credentials are not returned.

## Dashboard aggregate

```ts

export type DashboardLecture = {
  id: UUID;
  title: string | null;
  starts_at: ISODateTime;
  ends_at: ISODateTime;
  status: string;
  subject: { id: UUID; code: string | null; name: string } | null;
  faculty: { id: UUID; professor_code: string | null; name: string; photo_url: string | null } | null;
  batch: { id: UUID; code: string; name: string } | null;
  course: { id: UUID; code: string; name: string } | null;
  branch: { id: UUID; code: string; name: string } | null;
  location: { id: UUID; code: string; name: string; branch_id: UUID } | null;
};

export type DashboardResponse = ApiResponse<{
  institute: { id: UUID; name: string; timezone: string; branding: Branding };
  student: { id: UUID; student_code: string; name: string; photo_url: string | null };
  enrollments: Array<{
    enrollment_id: UUID; enrollment_code: string; status: string;
    course: Pick<Course, "id" | "code" | "name"> | null;
    branch: Branch | null;
    batches: Array<{ assignment_id: UUID; roll_number: string | null; batch: Batch | null }>;
  }>;
  academic:
    | { enabled: false }
    | {
        enabled: true;
        schedule: {
          today: ISODate;
          upcoming_through: ISODate;
          today_lectures: DashboardLecture[];
          upcoming_lectures: DashboardLecture[];
        };
        attendance: {
          period: { from_date: ISODate; to_date: ISODate };
          summary: AttendanceSummary;
        } | null;
        assignments: { pending: DashboardPendingAssignment[]; contract: string };
        examinations: {
          upcoming: DashboardUpcomingExam[];
          recent_results: DashboardRecentResult[];
          contracts: string[];
        };
      };
  finances:
    | { enabled: false }
    | { enabled: true; summary: StudentFeeSummary };
  notifications: {
    recent: StudentNotification[];
    unread_count: number;
    total_recent: number;
  };
  announcements: {
    available: false;
    items: [];
    reason: string;
  };
}>;

export type StudentNotification = {
  id: UUID; institute_id: UUID; notification_type: string; title: string; message: string;
  action_data: JsonObject | null; read_at: ISODateTime | null; created_at: ISODateTime;
  expires_at: ISODateTime | null; category: string;
};

export type DashboardPendingAssignment = {
  id: UUID;
  title: string;
  due_at: ISODateTime | null;
  status: "returned" | "not_submitted";
  enrollment_ids: UUID[];
};

export type DashboardUpcomingExam = {
  id: UUID;
  title: string;
  exam_type: string;
  start_date: ISODate;
  end_date: ISODate;
  status: string;
};

export type DashboardRecentResult = {
  id: UUID;
  exam_id: UUID;
  title: string;
  examination_type: "offline" | "online_competitive";
  date: ISODate | ISODateTime | null;
  obtained_marks: number | null;
  maximum_marks: number | null;
  percentage: number | null;
  status: string;
};
```

Dashboard caps schedule buckets at 20, pending assignments at 10, upcoming exams at 8, recent results at 5, and recent notifications at 5. Optional academic and finance blocks are independent.

## Courses, batches and schedule

```ts

export type Course = {
  id: UUID; code: string; name: string; description: string | null;
  duration_value: number | null; duration_unit: string | null; status: string;
};

export type Branch = { id: UUID; code: string; name: string; status?: string };

export type Batch = {
  id: UUID; code: string; name: string; course_id: UUID; branch_id: UUID;
  start_date?: ISODate | null; end_date?: ISODate | null; status?: string;
};

export type FacultyAssignment = {
  id: UUID; professor_code: string | null; status: string; name: string;
  photo_url: string | null; subject_id: UUID | null; start_date: ISODate;
  end_date: ISODate | null; assignment_status: string;
};

export type StudentEnrollment = {
  enrollment_id: UUID; enrollment_code: string; status: string;
  admission_date: ISODate | null; start_date: ISODate | null;
  expected_end_date: ISODate | null; course?: Course | null; branch: Branch | null;
  batches: Array<{
    assignment_id: UUID; roll_number: string | null; start_date: ISODate;
    end_date: ISODate | null; batch: Batch | null; faculty: FacultyAssignment[];
  }>;
};

export type CourseListResponse = ApiResponse<{ enrollments: StudentEnrollment[] }>;

export type CourseDetailResponse = ApiResponse<{
  course: Course; subjects: Array<{ id: UUID; code: string | null; name: string }>;
  enrollments: StudentEnrollment[];
}>;

export type BatchListResponse = ApiResponse<{ assignments: Array<{
  assignment_id: UUID; start_date: ISODate; end_date: ISODate | null;
  roll_number: string | null; enrollment_id: UUID; enrollment_status: string;
  batch: Batch | null; faculty: FacultyAssignment[];
}> }>;

export type BatchDetailResponse = ApiResponse<{
  batch: Batch; course: Pick<Course, "id" | "code" | "name"> | null; branch: Branch | null;
  assignments: Array<{ assignment_id: UUID; start_date: ISODate; end_date: ISODate | null; roll_number: string | null; enrollment_id: UUID }>;
  faculty: FacultyAssignment[];
}>;

export type TimetableResponse = ApiResponse<{
  timetables: Array<{
    id: UUID; batch_id: UUID; professor_id: UUID; subject_id: UUID | null;
    classroom_id: UUID | null; day_of_week: number; start_time: string; end_time: string;
    effective_from: ISODate; effective_until: ISODate | null; status: string;
    faculty: FacultyAssignment | null;
  }>;
  from_date: ISODate; to_date: ISODate; timezone: string;
}>;

export type LectureListResponse = ApiResponse<{
  lectures: DashboardLecture[]; from_date: ISODate; to_date: ISODate; timezone: string;
}>;

export type HolidayListResponse = ApiResponse<{ holidays: Array<{
  id: UUID; branch_id: UUID | null; name: string; description: string | null;
  start_date: ISODate; end_date: ISODate;
}> }>;
```

## Attendance

```ts

export type AttendanceMetric = {
  total_sessions: number; present: number; late: number; absent: number;
  excused: number; attended: number; missed: number;
  attendance_percentage: number | null;
};

export type AttendanceGroup = AttendanceMetric & {
  id: UUID; code?: string | null; name: string;
};

export type AttendanceSummary = {
  lectures: AttendanceMetric & {
    total_eligible_lectures: number; attended_lectures: number; missed_lectures: number;
  };
  daily: AttendanceMetric;
  courses: AttendanceGroup[];
  subjects: AttendanceGroup[];
};

export type AttendanceSummaryResponse = ApiResponse<AttendanceSummary>;

export type DailyAttendanceResponse = PaginatedApiResponse<{
  attendance: Array<{
    id: UUID; attendance_date: ISODate; status: "present" | "late" | "absent" | "excused";
    marked_at: ISODateTime; attendance_type: string; session_id: UUID;
    batch_assignment_id: UUID; course: Course | null;
    batch: Pick<Batch, "id" | "code" | "name">; branch: Branch | null;
    lecture: DashboardLecture | null; check_in_at: ISODateTime | null;
    check_out_at: ISODateTime | null;
    visits: Array<{ id: UUID; status: string; checked_in_at: ISODateTime; checked_out_at: ISODateTime | null }>;
  }>;
  timezone: string;
}>;

export type LectureAttendanceResponse = PaginatedApiResponse<{
  attendance: Array<{
    id: UUID; status: "present" | "late" | "absent" | "excused";
    marked_at: ISODateTime; attendance_date: ISODate; attendance_type: string;
    session_id: UUID; batch_assignment_id: UUID; course: Course | null;
    batch: Pick<Batch, "id" | "code" | "name">; branch: Branch | null;
    lecture: DashboardLecture | null; check_in_at: null; check_out_at: null; visits: [];
  }>;
  timezone: string;
}>;
```

## Financial responses

```ts

export type StudentFeeSummary = {
  currency: string | "MULTI" | null; agreement_count: number;
  base_amount: Money; discount_amount: Money; scholarship_amount: Money;
  additional_charges_amount: Money; agreed_amount: Money;
  effective_adjustment_amount: Money; effective_amount: Money; paid_amount: Money;
  outstanding_balance: Money; overdue_amount: Money; unallocated_credit: Money;
  next_due_date: ISODate | null;
  upcoming_installments: Array<{ agreement_id: UUID; installment_id: UUID; due_date: ISODate; amount: Money; course_id: UUID | null }>;
  overdue_installments: Array<{ agreement_id: UUID; installment_id: UUID; due_date: ISODate; amount: Money; course_id: UUID | null }>;
};

export type FeeSummaryResponse = ApiResponse<{
  currency: string | "MULTI" | null; total_agreed_fees: Money; effective_fee_amount: Money;
  total_paid_amount: Money; outstanding_balance: Money; overdue_amount: Money;
  upcoming_installment_amount: Money; upcoming_installment_due_date: ISODate | null;
  course_summaries: Array<{
    course: { id: UUID; code: string; name: string }; currency: string;
    total_agreed_fees: Money; effective_fee_amount: Money; effective_adjustment_amount: Money;
    total_paid_amount: Money; outstanding_balance: Money; overdue_amount: Money;
    upcoming_installment_amount: Money; upcoming_installment_due_date: ISODate | null;
  }>;
}>;

export type FeeAgreementResponse = ApiResponse<{ agreement: {
  id: UUID; currency: string; base_amount: Money; discount_type: string | null;
  discount_value: string | null; discount_amount: Money; scholarship_amount: Money;
  additional_charges: Array<{ name: string | null; amount: Money }>;
  agreed_amount: Money; effective_adjustment_amount: Money; effective_amount: Money;
  agreement_status: "paid" | "overdue" | "partially_paid" | "unpaid";
  agreed_at: ISODateTime; enrollment: {
    id: UUID; enrollment_code: string; status: string;
    course: Course | null; branch: Branch | null;
  };
  financial_summary: {
    paid_amount: Money; outstanding_balance: Money; overdue_amount: Money;
    unallocated_credit: Money; next_due_date: ISODate | null;
  };
  installments: Array<{
    id: UUID; installment_number: number; name: string; amount: Money;
    due_date: ISODate; paid_amount: Money; remaining_amount: Money;
    payment_status: string; due_status: string; schedule_status: "effective" | "superseded";
  }>;
} }>;

export type InstallmentsResponse = PaginatedApiResponse<{ installments: Array<{
  id: UUID; installment_number: number; name: string; amount: Money; due_date: ISODate;
  paid_amount: Money; remaining_amount: Money; payment_status: string; due_status: string;
  schedule_status: "effective" | "superseded";
  fee_agreement: { id: UUID; currency: string; course: Course | null };
}> }>;

export type PaymentsResponse = PaginatedApiResponse<{ payments: Array<{
  id: UUID; payment_code: string; amount: Money; payment_method: string;
  payment_date: ISODate; status: string;
  fee_agreement: { id: UUID; currency: string; course: Course | null };
  allocations: Array<{ id: UUID; installment_id: UUID | null; amount: Money; entry_type: string; created_at: ISODateTime }>;
  receipt: { receipt_number: string; status: "issued" | "voided"; issued_at: ISODateTime } | null;
}> }>;

export type AdjustmentsResponse = PaginatedApiResponse<{ adjustments: Array<{
  id: UUID; adjustment_type: string; direction: string; amount: Money;
  effective_date: ISODate; reverses_adjustment_id: UUID | null;
  fee_agreement: { id: UUID; course: Course | null };
}> }>;

export type RefundsResponse = PaginatedApiResponse<{ refunds: Array<{
  id: UUID; refund_code: string; amount: Money; refund_method: string;
  refund_date: ISODate; payment_id: UUID | null;
  fee_agreement: { id: UUID; course: Course | null };
}> }>;

export type ReceiptResponse = ApiResponse<{ receipt: {
  id: UUID; receipt_number: string; status: "issued" | "voided"; issued_at: ISODateTime;
  snapshot: {
    institute: { id: UUID | null; name: string | null; code: string | null; branding: { logo_url: string | null } | null } | null;
    branch: { id: UUID; name: string; code: string } | null;
    student: { id: UUID; code: string; name: string } | null;
    enrollment: { id: UUID; code: string; course_id: UUID; course_name: string } | null;
    payment: { id: UUID; code: string; amount: Money; method: string; payment_date: ISODate; currency: string } | null;
  } | null;
  payment: { id: UUID; payment_code: string; payment_date: ISODate; amount: Money; payment_method: string };
  fee_agreement: { id: UUID; currency: string; course: Course | null };
}> }>;
```

Agreement, installment, payment, adjustment and refund lists are paginated and return safe projections. See [student-institute-apis.md](./student-institute-apis.md) for filters. A receipt response contains an allowlisted snapshot; it does not include a file URL.

## Materials, files and assignments

```ts

export type AcademicFileSummary = { id: UUID; file_name: string; mime_type: string; size_bytes: number };

export type AssignmentFileSummary = { id: UUID; name: string; mime_type: string; size_bytes: number };

export type SignedAcademicFileResponse = ApiResponse<{
  url: string; expires_in_seconds: 60;
}>;

export type AcademicMaterial = {
  id: UUID; title: string; description: string | null;
  resource_type: "document" | "image" | "external_link" | "video_link";
  published_at: ISODateTime; courses: Array<Pick<Course, "id" | "code" | "name">>;
  subject: { id: UUID; code: string | null; name: string } | null;
  batches: Batch[]; branches: Branch[];
  author: { id: UUID; name: string; photo_url: string | null } | null;
  attachments: AcademicFileSummary[]; resource_url: string | null;
};

export type AcademicMaterialListResponse = ApiResponse<{
  materials: AcademicMaterial[]; pagination: { total: number; limit: number; offset: number };
}>;

export type AssignmentSubmissionSummary = {
  id: UUID; enrollment_id: UUID; status: string; submitted_at: ISODateTime;
  is_late: boolean; marks_obtained: number | null; feedback: string | null;
  evaluated_at: ISODateTime | null;
};

export type AcademicAssignment = {
  id: UUID; title: string; description: string | null; status: string;
  published_at: ISODateTime; due_at: ISODateTime | null; max_marks: number | null;
  submission_mode: "online" | "offline" | "either"; courses: Course[];
  subject: { id: UUID; code: string | null; name: string } | null;
  batches: Array<Pick<Batch, "id" | "code" | "name" | "course_id" | "branch_id">>;
  faculty: Array<{ id: UUID; code: string | null; name: string; photo_url: string | null }>;
  author: { id: UUID; name: string; photo_url: string | null } | null;
  attachments: AssignmentFileSummary[];
  submission_statuses: Array<{ enrollment_id: UUID; status: string; submitted_at: ISODateTime | null; is_late: boolean }>;
  submission_status: string;
  submissions: AssignmentSubmissionSummary[];
};

export type AcademicAssignmentListResponse = PaginatedApiResponse<{ assignments: AcademicAssignment[] }>;

export type AssignmentSubmissionDetail = {
  id: UUID; assignment_id: UUID; enrollment_id: UUID; batch_assignment_id: UUID | null;
  submission_text: string | null; attachments: Array<{ file_id: UUID; name: string }>;
  submission_type: string; status: string; submitted_at: ISODateTime;
  marks_obtained: number | null; feedback: string | null; evaluated_at: ISODateTime | null;
  is_late: boolean;
};

export type AssignmentSubmissionCreateResponse = ApiResponse<{
  submission: {
    id: UUID; institute_id: UUID; assignment_id: UUID; enrollment_id: UUID;
    batch_assignment_id: UUID | null; submission_text: string | null;
    attachments: Array<{ file_id: UUID; name: string }>;
    submission_type: "online"; status: "submitted"; submitted_at: ISODateTime;
    marks_obtained: number | null; feedback: string | null;
    evaluated_by: UUID | null; evaluated_at: ISODateTime | null;
    created_at: ISODateTime; updated_at: ISODateTime;
  };
  late: boolean;
}>;

export type AssignmentFileUploadResponse = ApiResponse<{ file: AcademicFileSummary }>;

export type AssignmentCreateRequest = {
  enrollment_id: UUID; submission_text?: string | null;
  attachments?: Array<{ file_id: UUID; name: string }>;
};
```

Assignment list/detail endpoints wrap these as `{data:{assignments:[...]},pagination}` or `{data:{assignment}}`. Submission detail is `{data:{submission: AssignmentSubmissionDetail}}`; submission list is `{data:{submissions: AssignmentSubmissionSummary[]}}`. Upload returns `{data:{file:AcademicFileSummary}}`. The file download returns the signed URL response above.

## Academic performance

```ts

export type TrendMonth = { month: string; percentage: number | null };

export type CoursePerformance = {
  enrollment_id: UUID; enrollment_code: string; enrollment_status: string;
  course: Pick<Course, "id" | "code" | "name"> | null;
  batch_assignments: Array<{ id: UUID; enrollment_id: UUID; batch_id: UUID; start_date: ISODate; end_date: ISODate | null; batch: Batch | null }>;
  attendance: AttendanceGroup | null; subject_attendance: AttendanceGroup[];
  assignments: { eligible: number; submitted: number; pending: number; evaluated: number; awarded_marks: number; maximum_marks: number; grading_percentage: number | null; completion_percentage: number | null };
  assignment_subjects: Array<{ subject_id: UUID; eligible: number; submitted: number; evaluated: number; awarded_marks: number; maximum_marks: number; grading_percentage: number | null; completion_percentage: number | null }>;
  assignment_subject_trends: Array<{ subject_id: UUID; months: Array<{ month: string; eligible: number; submitted: number; percentage: number | null }> }>;
  examinations: { result_count: number; obtained_marks: number; maximum_marks: number; results: Array<{ exam_id: UUID; title: string; exam_type: string; date: ISODate; obtained_marks: number | null; maximum_marks: number | null; percentage: number | null; result_status: string | null; subjects: Array<{ subject_id: UUID | null; title: string; obtained_marks: number | null; maximum_marks: number | null; outcome: string }> }> };
  practice: { completed_attempts: number; latest_percentage: number | null; best_percentage: number | null };
};

export type AcademicPerformanceResponse = ApiResponse<{ performance: {
  timezone: string; courses: CoursePerformance[];
  overall: {
    enrollment_count: number; attendance_percentage: number | null;
    assignments: { eligible: number; submitted: number; completion_percentage: number | null };
    examinations: { result_count: number; obtained_marks: number; maximum_marks: number };
    practice: { practice_test_count: number; attempt_count: number; completed_attempt_count: number; average_percentage: number | null; latest_percentage: number | null; best_percentage: number | null; accuracy_percentage: number | null; recent_attempts: Array<{ exam_id: UUID; enrollment_id: UUID; status: string; submitted_at: ISODateTime | null; obtained_marks: number | null; maximum_marks: number | null; correct_answers: number | null; incorrect_answers: number | null; unanswered_questions: number | null; percentage: number | null }> };
  };
  trends: {
    attendance: Array<{ month: string; attended: number; eligible_marks: number; percentage: number | null }>;
    attendance_by_subject: Array<{ subject_id: UUID; months: Array<{ month: string; attended: number; eligible_marks: number; percentage: number | null }> }>;
    assignment_completion: Array<{ month: string; eligible: number; submitted: number; percentage: number | null }>;
    examinations: Array<{ date: ISODate; course_id: UUID | null; percentage: number | null }>;
    practice: Array<{ date: ISODateTime; enrollment_id: UUID; percentage: number | null }>;
  };
  recent_performance: Array<JsonObject>;
}> }>;

export type CoursePerformanceResponse = ApiResponse<{ course_performance: CoursePerformance[]; trends: AcademicPerformanceResponse["data"]["performance"]["trends"]; timezone: string }>;

export type SubjectPerformanceResponse = ApiResponse<{ subject_id: UUID; courses: Array<JsonObject>; timezone: string }>;
```

The course and subject endpoints return subsets of the same calculated course performance, with `404` when the student has no matching course/subject relationship.
