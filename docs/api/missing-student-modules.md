# Missing Student-Facing API Modules (CRM-Only Today)

All modules below exist in `studentconnect-backend` @ `f6a01a4` **exclusively** under `/v1/institutes/:instituteId/*` guarded by `requireInstituteAuth`, `requireInstituteContext`, and CRM RBAC permissions (plus `requireActiveSubscription` / `requireFeatureEntitlement` where noted).

**None** of these tables have student RLS `SELECT`/`INSERT`/`UPDATE` policies matching `students.auth_id = auth.uid()`. Students **cannot** call any endpoint listed below.

---

## 2. Student Profile & Digital ID Card

- **Status:** `MISSING`
- **Existing CRM-only routes:**
  - `src/modules/students/profiles.routes.ts` (`/students`, `/students/:studentId`, `/students/:studentId/overview`, `/students/:studentId/documents*`) — requires `student.profiles.read|manage` or `student.documents.read|manage` + active subscription.
  - `src/modules/students/id-cards/id-cards.routes.ts` (`/student-id-cards/issue`, `/student-id-cards/resolve`, `/students/:studentId/id-cards`, `/student-id-cards/:cardId/replace`, `/student-id-cards/:cardId/revoke`) — requires `student.profiles.read|manage` + active subscription.
- **Required student-facing APIs:**
  - `GET /v1/student/institutes/:instituteId/profile` (own profile, masked/approved fields, guardians, active enrollment summary).
  - `GET /v1/student/institutes/:instituteId/id-card` (own active digital ID card payload & QR/verification code).
  - Optional: profile correction request flow; private document download (blocked on storage provider).

---

## 3. Course Enrollments & Batch Information

- **Status:** `MISSING`
- **Existing CRM-only routes:**
  - `src/modules/students/admissions/admissions.routes.ts` (`/admissions`, `/enrollments`, `/enrollments/:enrollmentId`) — requires `student.enrollments.read|manage`.
  - `src/modules/students/batch-allocations/batch-allocations.routes.ts` (`/batches/:batchId/students`) — requires `student.batch_assignments.read|manage`.
  - `src/modules/academic/batches/batches.routes.ts`, `courses.routes.ts`, `subjects.routes.ts`, `sessions.routes.ts` — require `academic.*.read|manage`.
- **Required student-facing APIs:**
  - `GET /v1/student/institutes/:instituteId/enrollments` (own enrollments with course, session, branch, current batch, subjects, and professors).
  - `GET /v1/student/institutes/:instituteId/batches/:batchId` (scoped to student's assigned batch only).

---

## 4. Timetables, Lectures & Academic Holidays

- **Status:** `MISSING`
- **Existing CRM-only routes:**
  - `src/modules/academic/timetables/timetables.routes.ts` (`/timetables*`, `/lectures*`) — requires `academic.timetables.read|manage`.
  - `src/modules/academic/holidays/holidays.routes.ts` (`/holidays*`) — requires `academic.timetables.read|manage`.
- **Required student-facing APIs:**
  - `GET /v1/student/institutes/:instituteId/lectures?from=&to=&batch_id=&subject_id=` (student's scheduled/rescheduled/cancelled lectures across active batch assignments).
  - `GET /v1/student/institutes/:instituteId/timetables` (active weekly timetable(s) for student's assigned batch(es)).
  - `GET /v1/student/institutes/:instituteId/holidays?from=&to=` (institute/branch-applicable academic holidays).

---

## 5. Daily & Lecture Attendance

- **Status:** `MISSING`
- **Existing CRM-only routes:**
  - `src/modules/institutes/attendance/attendance.routes.ts` (`/attendance/visits*`, `/attendance/students/:studentId/visits`, etc.) — requires `institute.attendance.*` + `academic.enabled`.
  - `src/modules/academic/attendance/attendance.routes.ts` (`/attendance-sessions*`, `/students/:studentId/attendance-history`, `/batches/:batchId/attendance-summary`, `/subjects/:subjectId/attendance-summary`) — requires `academic.attendance.*` + `academic.enabled`.
- **Required student-facing APIs:**
  - `GET /v1/student/institutes/:instituteId/attendance/summary?from=&to=&subject_id=` (overall + per-subject percentage, counts).
  - `GET /v1/student/institutes/:instituteId/attendance/lectures?from=&to=&subject_id=` (lecture attendance history).
  - `GET /v1/student/institutes/:instituteId/attendance/daily?from=&to=` (daily check-in/out visits).

---

## 6. Fees, Installments & Receipts

- **Status:** `MISSING`
- **Existing CRM-only routes:**
  - `src/modules/students/fees/fees.routes.ts` (`/fee-agreements*`, `/fee-agreements/enrollment/:enrollmentId`) — requires `student.fees.read|manage` + `fees.enabled`.
  - `src/modules/students/fee-collections/collections.routes.ts` (`/payments*`, `/receipts*`, `/fee-collections/report`) — requires `student.fees.read|manage` + `fees.enabled`.
  - `src/modules/students/fee-adjustments/adjustments.routes.ts` (`/fee-adjustments`, `/fee-refunds`, etc.) — requires `student.fees.read|manage` + `fees.enabled`.
- **Required student-facing APIs:**
  - `GET /v1/student/institutes/:instituteId/fees/summary` (total agreed, paid, pending, overdue, next due date).
  - `GET /v1/student/institutes/:instituteId/fees/agreements` & `/installments`.
  - `GET /v1/student/institutes/:instituteId/fees/payments` & `/receipts` (plus signed receipt download once storage provider is approved).

---

## 7. Academic Materials & Private File Access

- **Status:** `MISSING`
- **Existing CRM-only routes:**
  - `src/modules/academic/materials/materials.routes.ts` (`/academic-materials*`, `/students/:studentId/academic-materials`) — requires `academic.materials.read|manage` (plus `student.enrollments.read|manage` for student list).
- **Storage Blocker:** `public.shared_files` stores **metadata only**. There is **no** binary upload/download endpoint, storage provider integration, MIME allowlist, size/quota policy, or signed URL generator anywhere in `studentconnect-backend`.
- **Required student-facing APIs:**
  - `GET /v1/student/institutes/:instituteId/materials?subject_id=&search=&limit=&offset=` (published materials targeting student's batch/enrollment).
  - `GET /v1/student/institutes/:instituteId/materials/:materialId` (detail + short-lived authorized download URL once storage is implemented).

---

## 8. Assignments, Submissions & Evaluation Feedback

- **Status:** `MISSING`
- **Existing CRM-only routes:**
  - `src/modules/academic/assignments/assignments.routes.ts` (`/academic-assignments*`, `/students/:studentId/academic-assignments`, `/submissions*`, `/evaluation`) — requires `academic.assignments.read|manage` (plus `student.enrollments.read|manage` for student list).
- **Storage Blocker:** Assignment attachment references in `shared_files` are metadata-only; binary upload/download is unimplemented.
- **Required student-facing APIs:**
  - `GET /v1/student/institutes/:instituteId/assignments?status=&subject_id=&limit=&offset=` (published/closed assignments targeting student).
  - `GET /v1/student/institutes/:instituteId/assignments/:assignmentId` (prompt, attachments, due date, own submission & evaluation feedback).
  - `POST /v1/student/institutes/:instituteId/assignments/:assignmentId/submissions` (online text/file submission for eligible student).
  - Authorized attachment upload/download endpoints (blocked on shared storage provider/policy).

---

## 9. Offline Examinations & Published Results

- **Status:** `MISSING`
- **Existing CRM-only routes:**
  - `src/modules/academic/examinations/examinations.routes.ts` (`/academic-exams*`) — requires `academic.exams.read|manage`.
  - `src/modules/academic/exam-results/exam-results.routes.ts` (`/academic-exams/:examId/results*`, `/students/:studentId/exam-results*`) — requires `academic.exams.read|manage|publish|correct`.
- **Required student-facing APIs:**
  - `GET /v1/student/institutes/:instituteId/exams?delivery_mode=&purpose=&status=&limit=&offset=` (student's eligible exam schedules/papers).
  - `GET /v1/student/institutes/:instituteId/exams/:examId/results` (published paper-wise marks, grade, attendance status, total, percentage — never exposing unpublished marks or audit events).
- **Note:** Finalized offline **rankings** are already exposed separately under `GET /v1/student/institutes/:instituteId/exams/:examId/rankings` (see [rankings-rewards-achievements.md](./rankings-rewards-achievements.md)).

---

## 13. Academic Performance & Progress

- **Status:** `PARTIAL` (practice-only progress exists; formal academic reporting is `MISSING`)
- **Existing student route (practice only):** `GET /v1/student/institutes/:instituteId/practice-progress` (documented in [student-practice-tests.md](./student-practice-tests.md#2-practice-progress-summary)).
- **Existing CRM-only routes:**
  - `src/modules/academic/reporting/reporting.routes.ts` (`/academic-reports/overview`, `/academic-reports/students/:studentId`, `/academic-reports/batches/:batchId`, `/academic-reports/courses/:courseId`, `/academic-reports/subjects/:subjectId`) — requires any of `academic.{attendance,assignments,exams}.{read,manage}`, `academic.courses.read`, or `academic.batches.read`.
- **Required student-facing APIs:**
  - `GET /v1/student/institutes/:instituteId/performance` (own attendance, assignments, published official offline/competitive exams, subject-wise trends, and practice summary).
