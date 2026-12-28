# Student Communication APIs

**Backend source of truth:** `studentconnect-backend`, `features/notification-module`, HEAD `12e464073625d93be9e8c415f53d22d92bf232a7` (merge `12e4640`, COM-BE-39). This document describes only student-authenticated APIs. Institute CRM and platform communication management routes are not Student Portal contracts.

## Shared authentication and scope

Send `Authorization: Bearer <student_access_jwt>` to every route below. The backend resolves the Student Portal identity from the token; callers never supply a student ID. Institute routes also require `:instituteId` to identify an active membership in an active institute with Student Portal entitlement and an active subscription. A restricted student receives `403 STUDENT_MEMBERSHIP_RESTRICTED`; a membership that does not belong to the identity returns `404 STUDENT_MEMBERSHIP_NOT_FOUND`.

Notification routes are identity-wide. They can span the authenticated student's eligible institute memberships, and accept optional `institute_id` to scope to one. Announcement and preference routes are institute-scoped. Success responses use `{ "data": ... }`; notification and announcement lists include top-level `pagination`.

## Notifications

Routes are mounted at `/v1/student/notifications`. They filter by authenticated student ownership, institute membership and entitlement, and omit expired records. Notification list ordering is `created_at DESC, id DESC`; offset/limit is applied after institute results are combined. `category` is the exact `notification_type` string, not a broader preference category. No separate notification-detail endpoint exists.

| Method and path | Query or body | Result |
| --- | --- | --- |
| `GET /v1/student/notifications` | `institute_id` UUID optional; `category` trimmed 1–80 chars optional; `read_status=all\|read\|unread` optional, default `all`; `unread_only=true\|false` optional; `limit` integer 1–100, default 30; `offset` integer ≥0, default 0 | `{data:{notifications:[...]},pagination:{total,limit,offset}}` |
| `GET /v1/student/notifications/unread-count` | `institute_id` UUID optional; `category` trimmed 1–80 chars optional | `{data:{unread_count, institutes:[{institute_id,unread_count}]}}` |
| `PATCH /v1/student/notifications/:notificationId/read` | UUID path; optional `institute_id` UUID query | `{data:{notification:{id,read_at}}}` |
| `POST /v1/student/notifications/read` | Strict JSON body `{notification_ids: UUID[], institute_id?: UUID}`; 1–100 IDs | `{data:{updated_count}}` |
| `POST /v1/student/notifications/read-all` | Optional `institute_id` UUID query | `{data:{updated_count}}` |

`unread_only=true` cannot be combined with `read_status=read`. Unknown query/body keys and malformed UUIDs fail validation. Bulk operations silently skip IDs outside the student's ownership, selected institute, entitlement, or active/unexpired set. Individual read of an inaccessible, expired, or unauthorized notification returns `404 NOTIFICATION_NOT_FOUND`. The `read` endpoint sets `read_at` to the current time; it does not return the full notification.

```ts
type StudentNotification = {
  id: string;
  institute_id: string;
  notification_type: string;
  title: string;
  message: string;
  action_data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
  expires_at: string | null;
  category: string; // Equal to notification_type in this response.
};
type NotificationList = {
  data: { notifications: StudentNotification[] };
  pagination: { total: number; limit: number; offset: number };
};
```

Example:

```http
GET /v1/student/notifications?institute_id=8b05f173-9738-4dc7-bd91-6ed5bb3f010a&read_status=unread&limit=10&offset=0
Authorization: Bearer <student_access_jwt>
```

```json
{
  "data": {
    "notifications": [{
      "id": "f1f3ec3b-85a8-4ee1-a886-e60b24ac693a",
      "institute_id": "8b05f173-9738-4dc7-bd91-6ed5bb3f010a",
      "notification_type": "payment_confirmed",
      "title": "Payment confirmed",
      "message": "Your payment was recorded.",
      "action_data": {"resource_type":"payment","resource_id":"6e8a0e27-73e8-43fc-8823-953185fcf265","action":"view"},
      "read_at": null,
      "created_at": "2026-12-28T10:00:00.000Z",
      "expires_at": null,
      "category": "payment_confirmed"
    }]
  },
  "pagination": {"total": 1, "limit": 10, "offset": 0}
}
```

The example illustrates the current shape; the backend does not guarantee every notification has a resource reference or the same `action_data` keys. `event_key` is not returned by this API. Errors use `{error:{code,message}}`; common responses are `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `404 NOTIFICATION_NOT_FOUND` / `STUDENT_MEMBERSHIP_NOT_FOUND`, and `403` for restricted membership or institute access. Unexpected read/list/count failures return `500` with operation-specific codes.

### Notification types, preferences and entitlement filters

`category` on notification routes accepts any non-empty string up to 80 characters. The API does not publish a closed enum. Current student-facing types include:

| Family | Observed `notification_type` values | Entitlement filter |
| --- | --- | --- |
| Student lifecycle | `admission_confirmed`, `batch_assignment_changed` | None in the notification route |
| Fees | `fee_agreement_available`, `installment_due_date_changed`, `installment_reminder_due`, `payment_confirmed`, `receipt_available`, `fee_adjustment_applied`, `fee_refund_processed` | `fees.enabled` |
| Attendance | `absence_finalized`, `attendance_corrected` | `academic.enabled` |
| Academic | `lecture_rescheduled`, `lecture_cancelled`, `holiday_changed`, `academic_material_published`, `assignment_published`, `assignment_deadline_changed`, `assignment_approaching`, `assignment_evaluated` | `academic.enabled` |
| Exams and results | `exam_scheduled`, `exam_approaching`, `exam_schedule_changed`, `exam_cancelled`, `results_published`, `results_corrected` | `academic.enabled` |
| Other academic notices | `ranking_published`, `reward_updated`, `student_achievement_verified`, `online_exam_published`, `practice_test_available` | `academic.enabled` |
| Announcements | `announcement_published` | No academic/fees entitlement filter |

The exact values are persisted legacy notification identifiers and do not always match the newer communication outbox event key. `category` in the notification object mirrors `notification_type`. With no category filter, disabled academic/fee notification families are omitted before pagination and unread counts; a category query for a disabled family returns no items/count. A student's personal preference can suppress notification creation, but does not hide an already published announcement from the announcement API.

## Announcements

| Method and path | Query / path | Response |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/announcements` | `limit` integer 1–100, default 20; `offset` integer 0–1,000,000, default 0. Strict query object. | `{data:{announcements:[...],pagination:{limit,offset,total,has_more}}}` |
| `GET /v1/student/institutes/:instituteId/announcements/:announcementId` | UUID announcement path | `{data:{announcement:...}}` |
| `GET /v1/student/institutes/:instituteId/announcements/:announcementId/attachments/:fileId` | UUID announcement and file paths | `{data:{url,expires_in_seconds:60}}` |

Student-visible announcement fields are allowlisted: list rows contain `id`, `title`, `content`, `priority`, `published_at`, `expires_at`, `corrected_from_announcement_id`, and `attachments`; detail adds `publication_revision`. Attachment entries contain `file_id`, `original_filename`, `mime_type`, and `size_bytes`. Attachment URLs are signed for 60 seconds and the storage key is never returned. Content is returned as stored text; no Markdown/HTML rendering contract is imposed by the API. There is no read or acknowledgement endpoint and no student-facing announcement filter beyond pagination.

Visibility requires the authenticated student's current active membership and membership in the audience snapshot captured when the announcement was published. The announcement must still have `status = published` and either no expiry or `expires_at` in the future. Withdrawn, archived, unpublished, expired, or out-of-snapshot announcements are unavailable. Snapshot targeting can represent institute-wide, branch, batch, and individual recipients when authored, but this endpoint does not expose target definitions or let the student filter by them. Changing notification preferences does not change announcement visibility. Attachment access repeats announcement and snapshot authorization and checks the backing private file; unavailable details/attachments return 404 rather than disclosing their existence.

```json
{
  "data": {
    "announcements": [{
      "id": "9701edca-485d-4f90-8f80-d4a068273002",
      "title": "Schedule update",
      "content": "Classes resume Monday.",
      "priority": "important",
      "published_at": "2026-12-28T10:00:00.000Z",
      "expires_at": null,
      "corrected_from_announcement_id": null,
      "attachments": [{"file_id":"9f41c75d-f82b-449c-a216-33052f494c00","original_filename":"schedule.pdf","mime_type":"application/pdf","size_bytes":48210}]
    }],
    "pagination": {"limit":20,"offset":0,"total":1,"has_more":false}
  }
}
```

## Personal communication preferences

These routes read and update the authenticated student's own preference record for one active institute membership. They do not accept a student ID.

| Method and path | Query/body | Response |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/communication-preferences` | None | `{data:{version:1,updated_at,channels,categories}}` |
| `PATCH /v1/student/institutes/:instituteId/communication-preferences` | Strict partial object `{channels?: Partial<Record<Channel,boolean>>, categories?: Partial<Record<PreferenceCategory,boolean>>}`; at least one flag | Same shape, with merged values and new `updated_at` |
| `GET /v1/student/institutes/:instituteId/communication-preferences/effective?category=...` | Required category enum below | `{data:{category,channels:[...]}}` |
| `GET /v1/student/institutes/:instituteId/communication-consent?channel=...&category=...` | Both required; channel is `email\|sms\|whatsapp`; category enum below | `{data:{channel,category,contacts:[{contact_ref,state,effective_at}]}}` |

Channels: `in_app`, `email`, `sms`, `whatsapp`. Preference categories: `announcement`, `enquiry`, `student`, `fees`, `attendance`, `academic`, `exam`, `website`, `communication`, `subscription`. A preference patch merges supplied flags and preserves unrelated values. Older `<channel>` or `<channel>_enabled` booleans can seed channel values when `communication_v1` is absent. Unset personal channel/category preferences do not suppress delivery; explicit `false` does. The personal object is version `1`, not a client-controlled optimistic version. Invalid/empty patches and unknown keys return `400 VALIDATION_ERROR`.

Effective availability returns one item per channel with `status: available|deferred|unavailable`, a safe `reason`, and `available_at` only when deferred. Shared policy combines student preferences with institute-wide channel, category, category/channel and event policy. For `in_app`, institute policy and personal preferences can suppress notifications; quiet hours never defer in-app delivery. External delivery remains unavailable while provider, consent/compliance, entitlement and accounting activation gates are unresolved. Preference toggles cannot enable a channel the institute policy disables, cannot configure a provider, and cannot guarantee a delivery. Announcements remain visible even when announcement notifications are suppressed.

Consent status is read-only for the student and reports only the student's own current contact reference(s), hashed `contact_ref`, state (`missing|consent|revoke|opt_out`) and `effective_at`. It excludes raw contact values and guardian consent. There is no student self-service consent write endpoint; current backend consent-write contract requires a member actor and verified evidence for grants.

## Event registry and delivery coverage

The outbox event key describes a business event; the student notification `notification_type` is a separate legacy presentation/filter identifier. Events below are present in the backend registry and have student-targeting behavior or reminder handling. Event delivery is policy-gated; the default in-app policy is enabled for the implemented student events. Student preference, institute category/channel policy, active recipient status, and relevant entitlement checks can suppress delivery. Current student event delivery is in-app. External email/SMS/WhatsApp delivery is not available to students while COM-BE-37 gates remain closed. `scheduled` means a reminder worker/scheduler processes it; all other listed business events are event-driven/immediate.

| Outbox event key | Trigger / student recipient | Category; timing | Resource/action metadata available in notification |
| --- | --- | --- | --- |
| `student.admission_confirmed` | Admission confirmation for the admitted student | `student`; immediate | Student resource reference where provided; not every legacy row is guaranteed a complete navigation object |
| `student.batch_assignment_changed` | Student batch assignment creation/change | `student`; immediate | Batch/assignment reference where provided |
| `fees.agreement_available` | Fee agreement made available | `fees`; immediate | Fee agreement reference |
| `fees.installment_due_date_changed` | Installment due date changed | `fees`; immediate | Installment reference |
| `fees.installment_reminder_due` | Upcoming/overdue installment reminder | `fees`; scheduled | Installment reference |
| `fees.payment_confirmed` | Payment confirmed | `fees`; immediate | Payment reference |
| `fees.receipt_available` | Receipt made available | `fees`; immediate | Receipt reference |
| `fees.adjustment_applied` | Fee adjustment applied | `fees`; immediate | Agreement/fee reference where supplied |
| `fees.refund_processed` | Refund processed | `fees`; immediate | Refund/payment reference where supplied |
| `attendance.absence_finalized` | Student absence finalized | `attendance`; immediate | Attendance record reference |
| `attendance.corrected` | Attendance corrected | `attendance`; immediate | Attendance record reference |
| `academic.lecture_rescheduled` | Relevant lecture rescheduled | `academic`; immediate | `resource_type: academic_lecture`, `resource_id`, `action: view` |
| `academic.lecture_cancelled` | Relevant lecture cancelled | `academic`; immediate | `resource_type: academic_lecture`, `resource_id`, `action: view` |
| `academic.holiday_changed` | Holiday created/changed/deleted or removed from scope | `academic`; immediate | `resource_type: academic_holiday`, `resource_id`, `action: view` where a holiday record exists |
| `academic.material_published` | Material published to the student's eligible course/batch audience | `academic`; immediate | Material reference when provided |
| `academic.assignment_published` | Assignment published to eligible enrollment | `academic`; immediate | Assignment reference |
| `academic.assignment_deadline_changed` | Assignment deadline changed | `academic`; immediate | Assignment reference |
| `academic.assignment_approaching` | Not-submitted assignment deadline reminder | `academic`; scheduled | Assignment and enrollment context as available |
| `academic.assignment_evaluated` | Student submission evaluated | `academic`; immediate | Assignment/submission reference where provided |
| `exam.scheduled` | Exam scheduled for eligible enrolled student | `exam`; immediate | `resource_type: academic_exam`, `resource_id`, `action: view` |
| `exam.approaching` | Configured exam reminder for eligible enrollment | `exam`; scheduled | `resource_type: academic_exam`, `resource_id`, `action: view` |
| `exam.schedule_changed` | Exam schedule changed for eligible enrollment | `exam`; immediate | `resource_type: academic_exam`, `resource_id`, `action: view` |
| `exam.cancelled` | Exam cancelled for eligible enrollment | `exam`; immediate | `resource_type: academic_exam`, `resource_id`, `action: view` |
| `exam.results_published` | Results published to eligible student | `exam`; immediate | `resource_type: academic_exam`, `resource_id`, `action: view` |
| `exam.results_corrected` | Published result corrected | `exam`; immediate | `resource_type: academic_exam`, `resource_id`, `action: view` |
| `ranking.published` | Ranking published to eligible student | `exam`; immediate | Ranking reference where provided |
| `reward.status_changed` | Student reward status changed | `exam`; immediate | Reward reference where provided |
| `announcement.published` | Published announcement's publication-time student audience snapshot | `announcement`; immediate | `resource_type: announcement`, `resource_id`, `action: view` |

Other registered events are not student-facing under current targeting: enquiry and follow-up events target staff; website publication, communication credit/provider/delivery/purchase and subscription events target institute members; auth and platform events are not Student Portal notifications. `student.enrollment_created` and `academic.lecture_published` are registered but do not have a current student notification policy/handler. Missing lifecycle reminders and unimplemented event families must not be inferred from the registry. This registry is an implementation snapshot rather than a promise that every student receives every event: recipient resolution, enrollment status, event policy, category/channel policy, personal preference, and feature entitlement remain authoritative.

### Contextual navigation

Notification `action_data` is returned as opaque JSON and may be null. Where populated, current convention is a `resource_type`, `resource_id`, and sometimes `action: "view"`; historical variants can include additional contextual identifiers. The backend notification API does not promise a complete per-event schema or a destination URL. Existing portal routes include `/courses`, `/batches`, `/fees`, `/fees/installments`, `/fees/payments`, `/fees/receipts`, `/learn/assignments`, `/learn/assignments/:assignmentId`, `/learn/materials`, `/learn/schedule`, `/exams`, `/exams/:examId`, `/exams/results`, `/exams/results/:examId`, and `/notifications`. Current portal notification routing derives a destination from recognized notification type/resource identifiers and falls back to a module list or `/notifications`; this mapping is frontend behavior, not a backend guarantee. Courses/enrollments, batches, installment/payment/receipt, lecture/timetable, attendance, assignment, examination/result, and announcement resource references are not uniformly present. Each destination API still enforces its own authorization.

## Security and error behavior

All communication APIs above use student authentication; CRM staff routes under `/v1/institutes/...`, student administration routes under `/v1/students/...`, and `/v1/platform/...` routes are not student contracts. Notifications bind every query/update to the token's student profile and institute. Announcement access binds to the active student's publication snapshot. Preference writes bind to that student's own membership. No client-supplied student ID can widen access.

| Status | Meaning in these route groups |
| --- | --- |
| `400 VALIDATION_ERROR` | Invalid UUID, query/body, unsupported preference/channel/category, or strict-object unknown key |
| `401 UNAUTHENTICATED` | Missing/invalid Student Portal authentication |
| `403` | Restricted membership, inactive institute, missing subscription/portal entitlement, or unavailable required context |
| `404` | Membership/notification/announcement/attachment is absent or outside the caller's authorized scope |
| `409 VERSION_CONFLICT` | Concurrent preference update lost its compare-and-set check |
| `500` | Operation-specific backend lookup/update failure |
| `503 ENTITLEMENT_LOOKUP_FAILED` | Backend could not verify institute subscription/entitlement |

## Backend source and verification evidence

Source references at backend HEAD `12e4640`:

- Notification routes: `src/modules/academic/exam-attempts/student-notifications.routes.ts`; registration: `src/app.ts`.
- Student announcement routes and projections: `src/modules/communication/announcements/student-announcements.routes.ts`, `student-announcements.service.ts`, and `announcements.service.ts`.
- Preference, effective availability and student consent status routes: `src/modules/communication/settings/settings.routes.ts`; schemas/defaults: `settings/policy.ts`; read/write merge: `settings/settings.service.ts`; eligibility: `settings/eligibility.service.ts`.
- Event registry: `src/modules/communication/outbox/contracts.ts`; default policy/recipient intent: `src/modules/communication/settings/policy.ts`; automated notification handlers and migrations are referenced by the corresponding COM-BE-19 through COM-BE-36 feature records.
- Authorization: `src/middleware/student-auth.middleware.ts` and `student-institute-context.middleware.ts`.

Contracts were checked against route registrations, Zod schemas, services, migration-backed notification handlers, and test source including `tests/com-be-24-student-communication.unit.test.ts`, `tests/announcements.integration.test.ts`, `tests/communication-settings.integration.test.ts`, and `tests/student-auth.integration.test.ts`. Those test files were inspected but not executed for this documentation task. No live student-authenticated API calls were made. COM-BE-39 was confirmed in the backend branch tip and merge history; it changes stored policy backward compatibility and scheduler error isolation, and does not add student HTTP endpoints. COM-BE-38 remains undocumented/unverified in backend project state and is not being marked complete here.
