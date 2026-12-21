# SP-10 — Assignments & Submissions

**Status:** Implemented (Connected to SP-BE-10 private file access/upload and SP-BE-12 student assignment/submission APIs; live authenticated student browser verification requires student session credentials)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`), SP-04 (`docs/features/student-dashboard.md`), SP-06 (`docs/features/courses-batches-schedule.md`), SP-09 (`docs/features/academic-materials.md`)
**API Contract Source:** [`docs/api/student-institute-apis.md`](../api/student-institute-apis.md)

## Overview

Implements the mobile-first student Assignments & Submissions module inside the **Learn** section, reusing `lib/http.ts`, `useAcademicFileAccess`, `AttachmentList`, `FilePreviewModal`, `FileCategoryIconTile`, shared dashboard section states (`DashboardSectionSkeleton`, `DashboardSectionEmpty`, `DashboardSectionError`), `react-hook-form` + `zodResolver`, and `components/ui/` primitives. Zero CRM endpoints, zero public storage URLs, and zero fabricated lifecycle transitions.

## Routes (all gated by `academic.enabled`, `export const instant = false`)

| Route | Component | Purpose |
| --- | --- | --- |
| `/learn/assignments` | `AssignmentsListView` | Published/closed assignment workspace with lifecycle tabs (`All`, `Pending`, `Submitted`, `Evaluated`, `Overdue`), course/subject/status filters, search, multi-enrollment badges, and deadline countdowns. Supports `?course=`, `?subject=`, and `?status=` query params. |
| `/learn/assignments/[assignmentId]` | `AssignmentDetailView` | Full assignment metadata grid, description/instructions, submission requirements, eligibility/deadline alerts, authorized reference attachments (`type=assignment`), multi-enrollment switcher, and **Your Submission** tab (`SubmissionHistoryPanel`) with submitted text, authorized attachments (`type=submission`), late/lock indicators, returned feedback, and evaluated score/feedback. |
| `/learn/assignments/[assignmentId]/submit` | `AssignmentSubmitView` | Submission/resubmission flow with text input (max 20,000 chars), raw binary private file uploader (up to 20 files, 20 MiB each, 13 backend MIME types, progress bar, retry/remove), live deadline expiration detection, pre-finalization confirmation dialog, duplicate submission protection, and error state preservation. |
| `/learn/courses/[courseId]` | `CourseAssignmentsSection` | Embedded course-scoped assignments panel inside SP-06 `CourseDetailView` reusing `useStudentAssignments` and `AssignmentCard`. |

## API Endpoints Integrated

- `GET /v1/student/institutes/:instituteId/academic-assignments` (`course_id`, `subject_id`, `batch_id`, `submission_status`, `from_date`, `to_date`, `limit`, `offset`)
- `GET /v1/student/institutes/:instituteId/academic-assignments/:assignmentId`
- `GET /v1/student/institutes/:instituteId/academic-assignments/:assignmentId/submissions`
- `GET /v1/student/institutes/:instituteId/academic-assignments/:assignmentId/submissions/:submissionId`
- `PUT /v1/student/institutes/:instituteId/academic-assignments/:assignmentId/submission-files?enrollment_id=<uuid>` (`application/octet-stream`, `x-file-name`, `x-file-mime-type`)
- `POST /v1/student/institutes/:instituteId/academic-assignments/:assignmentId/submissions`
- `GET /v1/student/institutes/:instituteId/academic-files/:fileId/download?type=assignment|submission&id=<parentId>` (reused from SP-09)

## Backend Contract Notes & Limitations

- **No draft-save endpoint:** The backend does not support server-side draft saving. The submission UI clearly notes this and omits any fake Save as Draft action.
- **Resubmission & locking:** Only `returned` submissions on `published` `online`/`either` assignments can be resubmitted. `submitted`, `evaluated`, `closed`, and `offline` assignments are locked.
- **Late submissions:** The backend accepts submissions while an assignment remains `published` and flags them `late` / `is_late` when `submitted_at > due_at`. The UI updates in real time if the deadline passes while the form is open.
- **Overdue tab grouping:** The backend `submission_status` query parameter accepts `not_submitted`, `submitted`, `returned`, `evaluated`, and `late` (no `overdue` enum). The UI derives `Overdue` client-side from `due_at < now` and unsubmitted/returned status across the fetched batch (limit 100).
- **Allowlisted submission response:** `POST .../submissions` returns internal RPC columns including `institute_id` and `evaluated_by`. The Zod schema strips these and consumes only documented student-facing fields.
- **Upload response filename:** Backend `uploadAcademicFile` returns `original_filename`; the Zod schema accepts `original_filename` or `file_name` and normalizes it to `name`.
- **Evaluator identity & returned attachments:** Student submission detail projections omit evaluator name and returned attachment lists, so the UI does not fabricate them.
- **Submission attachment metadata:** Submission detail returns `{ file_id, name }` without `mime_type` or `size_bytes`; MIME type is inferred from the extension for icons/previews and size renders as `Size unknown`.
- **Zero marks vs unevaluated:** `marks_obtained === 0` with evaluated status renders explicitly as `0 / <max_marks>` rather than unevaluated.

## State, Caching & Security Rules

- All query keys nest under `["student", "institute-scoped", authId ?? "anonymous", instituteId, "assignments", ...]` so `selectInstitute()` and logout cancel and purge cached assignment/submission data.
- Successful submissions invalidate assignments, dashboard aggregate (`dashboardQueryKeys.root`), and future performance queries (`[..., "performance"]`).
- Switching enrollments on the submit form aborts and clears pending file uploads so uploaded files are never mixed across enrollments.
- Views remount keyed by `activeInstituteId`, and in-flight file uploads abort on unmount or institute change.
