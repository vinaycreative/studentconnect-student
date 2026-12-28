# SP-17 / COM-SP-01 — Student Notifications & Communication API Foundation

**Status:** Implemented (Connected to SP-BE-19 / COM-BE-39 student communication APIs)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`), SP-04 (`docs/features/student-dashboard.md`)
**API Contract Source:** [`docs/api/student-notifications.md`](../api/student-notifications.md)

## Overview

Implements the centralized student Notification Center (`/notifications`), live header notification bell dropdown (`NotificationBellMenu`), sidebar unread badge synchronization, dashboard notification integration, and the **COM-SP-01** student communication API foundation (notifications, announcements, personal preferences, effective channel availability, and read-only consent status).

## API Endpoints Integrated

### Notifications (identity-wide, optional `institute_id`)

- `GET /v1/student/notifications` (`institute_id`, `category`, `read_status`, `unread_only`, `limit`, `offset`)
- `GET /v1/student/notifications/unread-count` (`institute_id`, `category`)
- `PATCH /v1/student/notifications/:notificationId/read` (`institute_id`)
- `POST /v1/student/notifications/read` (`{ notification_ids, institute_id }`)
- `POST /v1/student/notifications/read-all` (`institute_id`)

### Announcements (institute-scoped)

- `GET /v1/student/institutes/:instituteId/announcements` (`limit`, `offset`)
- `GET /v1/student/institutes/:instituteId/announcements/:announcementId`
- `GET /v1/student/institutes/:instituteId/announcements/:announcementId/attachments/:fileId` (returns 60s signed URL)

### Personal Communication Preferences & Consent (institute-scoped)

- `GET /v1/student/institutes/:instituteId/communication-preferences`
- `PATCH /v1/student/institutes/:instituteId/communication-preferences` (strict partial `{ channels?, categories? }`, at least one flag required)
- `GET /v1/student/institutes/:instituteId/communication-preferences/effective?category=...`
- `GET /v1/student/institutes/:instituteId/communication-consent?channel=...&category=...` (read-only hashed `contact_ref`)

## Queries, Mutations & Cache Synchronization

Implemented in `features/notifications/`:

- `api.ts` — Zod-validated API functions reusing `lib/http.ts` (`instituteScoped: false` for identity-wide notification routes; automatic `instituteScoped: true` epoch/abort guards for `/student/institutes/:instituteId/...` routes).
- `schema.ts` / `types.ts` — Request, response, enum, and pagination schemas/types for notifications, announcements, preferences, effective availability, and consent status.
- `query-keys.ts` — Nested under `["student", "institute-scoped", authId, instituteId]` with isolated sibling subtrees (`notifications`, `announcements`, `communication-preferences`, `communication-consent`) so logout (`queryClient.clear()`) and institute switching (`purgeInstituteScopedQueries`) immediately purge cached data without cross-subtree over-invalidation.
- `hooks/use-notifications.ts` — TanStack Query hooks and mutations:
  - Notifications: `useStudentNotifications`, `useNotificationUnreadCount`, `useMarkNotificationReadMutation`, `useMarkSelectedReadMutation`, `useMarkAllReadMutation`.
  - Announcements: `useStudentAnnouncements`, `useStudentAnnouncementDetail`, `useStudentAnnouncementAttachmentUrlMutation`.
  - Preferences & consent: `useCommunicationPreferences`, `useUpdateCommunicationPreferencesMutation`, `useEffectiveCommunicationPreferences`, `useCommunicationConsentStatus` (`staleTime: 0`, `gcTime: 0` to match backend `Cache-Control: no-store`).
- Cache sync:
  - Notification read mutations invalidate `notificationsQueryKeys.root(authId, instituteId)` and `dashboardQueryKeys.notifications` / `notificationUnreadCount` without refetching announcements or preferences.
  - `useUpdateCommunicationPreferencesMutation` updates `notificationsQueryKeys.preferences(authId, instituteId)` with the server response and invalidates `notificationsQueryKeys.effectivePreferencesRoot(authId, instituteId)`.

## Key Details & Limitations

- All notification mutations pass the selected `institute_id` so mark-as-read / mark-all-as-read operations never affect unrelated institutes.
- Categories displayed in filters are strictly scoped to the backend's emitted `notification_type` values and filtered by active institute entitlements (`academic.enabled`, `fees.enabled`).
- Resource links resolve strictly to internal Student Portal routes using validated UUIDs from `action_data` (zero arbitrary external redirects).
- **Backend gaps / unsupported contracts (intentionally omitted):**
  - No separate notification detail endpoint (`GET /v1/student/notifications/:id`).
  - No announcement read/acknowledgement endpoint or non-pagination announcement filters.
  - No student self-service consent write endpoint (requires staff actor + verified evidence).
  - External channels (`email`, `sms`, `whatsapp`) remain unavailable while backend COM-BE-37 activation gates remain closed.
- No new polling, WebSocket infrastructure, push/email/SMS delivery, UI components, or backend modifications were introduced in COM-SP-01.
- Note: Existing SP-17 `useNotificationUnreadCount` retains its existing `refetchInterval: 60_000`.

## COM-SP-05 — Student Lifecycle & Fee Communication Integration

- **Supported student lifecycle notification types:**
  - `admission_confirmed` (`student.admission_confirmed`) → `BookOpenIcon`, links to `/learn/courses/:courseId` (or `/learn`).
  - `batch_assignment_changed` (`student.batch_assignment_changed`) → `UsersIcon`, links to `/learn/batches/:batchId` (or `/learn/courses/:courseId` / `/learn`).
  - Unsupported registered outbox event: `student.enrollment_created` (no backend student notification policy/handler).
- **Supported financial & reminder notification types:**
  - `installment_reminder_due` (`fees.installment_reminder_due`, scheduled) → `WalletIcon`, links to `/fees/agreements/:agreementId` (or `/fees/installments`).
  - `installment_due_date_changed` (`fees.installment_due_date_changed`) → `WalletIcon`, links to `/fees/agreements/:agreementId` (or `/fees/installments`).
  - `fee_agreement_available` (`fees.agreement_available`) → `WalletIcon`, links to `/fees/agreements/:agreementId` (or `/fees`).
  - `payment_confirmed` (`fees.payment_confirmed`) → `CheckCircle2Icon`, links to `/fees/receipts/:receiptId` when `receipt_id` is supplied (or `/fees/payments`).
  - `receipt_available` (`fees.receipt_available`) → `ReceiptIcon`, links to `/fees/receipts/:receiptId` (or `/fees/receipts`).
  - `fee_adjustment_applied` (`fees.adjustment_applied`) / `fee_refund_processed` (`fees.refund_processed`) → `WalletIcon`, links to `/fees/adjustments`.
- **Notification Center inline action links:** Displays safe contextual links (`View fees →`, `View receipt →`, `View course →`, `Read announcement →`, etc.) directly beneath each row's timestamp using validated UUIDs from `action_data` (never parses message text).
- **Data consistency:** No frontend fee calculations, reminder timers, or payment mutations exist in notifications; destination pages always load current authoritative data from their respective APIs.

## COM-SP-06 — Academic & Assignment Communication Integration

- **Timetable & lecture events:**
  - `lecture_rescheduled` (`academic.lecture_rescheduled`) → `CalendarClockIcon` (teal), links to `/learn/schedule` (`View timetable →`).
  - `lecture_cancelled` (`academic.lecture_cancelled`) → `CalendarX2Icon` (error), links to `/learn/schedule` (`View timetable →`).
  - `holiday_changed` (`academic.holiday_changed`) → `CalendarIcon`, links to `/learn/schedule` (`View timetable →`).
  - `academic.lecture_published` is registered in backend outbox without a student notification policy/handler (unsupported).
- **Attendance events:**
  - `absence_finalized` (`attendance.absence_finalized`) / `attendance_corrected` (`attendance.corrected`) → `CalendarCheck2Icon`, links to `/learn/attendance` (`View attendance →`).
- **Assignment & material events:**
  - `assignment_published` (`academic.assignment_published`) / `assignment_deadline_changed` (`academic.assignment_deadline_changed`) → `FileTextIcon`, links to `/learn/assignments/:assignmentId` or `/learn/assignments` (`View assignment →`).
  - `assignment_approaching` (`academic.assignment_approaching`, scheduled) → `ClockIcon` (warning), links to `/learn/assignments/:assignmentId` or `/learn/assignments` (`View assignment →`).
  - `assignment_evaluated` (`academic.assignment_evaluated`) → `FileTextIcon`, links to `/learn/assignments/:assignmentId` or `/learn/assignments` (`View feedback →`).
  - `academic_material_published` (`academic.material_published`) → `BookOpenIcon`, links to `/learn/materials/:materialId` or `/learn/materials` (`Open material →`).

## COM-SP-07 — Examination & Result Communication Integration

- **Examination events:**
  - `exam_scheduled` (`exam.scheduled`) / `online_exam_published` → `FileTextIcon`, links to `/exams/:examId` (`View examination →`) or `/exams` (`View examinations →`).
  - `exam_approaching` (`exam.approaching`, scheduled) → `ClockIcon` (warning), links to `/exams/:examId` (`View examination →`) or `/exams`.
  - `exam_schedule_changed` (`exam.schedule_changed`) → `CalendarClockIcon` (info), links to `/exams/:examId` (`View examination →`) or `/exams`.
  - `exam_cancelled` (`exam.cancelled`) → `CalendarX2Icon` (error), links to `/exams/:examId` (`View examination →`) or `/exams`.
- **Result & recognition events:**
  - `results_published` (`exam.results_published`) / `results_corrected` (`exam.results_corrected`) → `GraduationCapIcon` (success), links to `/exams/results/:examId` (`View result →`) or `/exams/results` (`View results →`).
  - `ranking_published` (`ranking.published`) → `TrophyIcon`, links to `/progress/rankings/:examId` or `/progress/rankings`.
  - `reward_updated` (`reward.status_changed`) → `GiftIcon`, links to `/progress/rewards`.
  - `student_achievement_verified` → `AwardIcon`, links to `/progress/achievements/:achievementId` or `/progress/rewards?tab=achievements`.
- **Identifier handling:** Resolves `exam_id` as well as backend `action_data: { resource_type: "academic_exam" | "exam", resource_id }` strictly with UUID validation. Backend remains authoritative for result publication and visibility.

## COM-SP-08 — Personal Notification Preferences

- **Route:** `/settings/notifications` (`NotificationPreferencesView`), linked from `SidebarNav` under `ACCOUNT`.
- **Actual backend granularity:** Independent global `channels` (`in_app`, `email`, `sms`, `whatsapp`) and `categories` (`student`, `academic`, `attendance`, `exam`, `fees`, `announcement`). No per-category × per-channel matrix exists in the backend API, so controls reflect exact backend granularity without fabricating combined toggles.
- **Unset semantics:** Unset personal flags do not suppress delivery (explicit `false` suppresses).
- **Effective availability:** Displays live backend `GET .../communication-preferences/effective` status (`Available`, `Deferred by quiet hours`, `Unavailable (institute/platform gate)`, `Consent required`) separately from personal toggles.
- **Update behavior:** Explicit `Save changes` / `Cancel` workflow sending only modified keys via `PATCH .../communication-preferences`; never mutates notification history, unread count, or published announcements.

## COM-SP-09 — Contextual Navigation & Communication UX Verification

- **Unified resolution:** Both `NotificationBellMenu` and `NotificationCenterView` share `resolveNotificationActionLink`, `getNotificationVisualMeta`, and COM-SP-01 mutation/cache hooks.
- **Added resource-id support:** `student_achievement_verified` (`resource_type: "achievement" | "student_achievement"`) and `practice_test_available` (`practice_test_id` / `resource_type: "practice_test"`).
- **Consistent row metadata:** `NotificationCenterView` displays `category · relative time` above the contextual action link (`View fees →`, `View assignment →`, `View result →`, `Read announcement →`).
- **Unavailable states:** `AnnouncementDetailView` provides both `View all announcements` and `Back to notifications` on `404`/`403`.
- **Verification:** Covered by `features/notifications/contextual-navigation.test.ts` verifying every supported `notification_type` resolves to an internal `/` route and unknown events return `null`.

## COM-SP-10 — Final Student Portal Communication Verification

- **Automated tests:** 9 test files, 21 suites, **54 / 54 passed** (`features/notifications/*.test.ts`).
- **Live unauthenticated route guards:** Verified `401` across all 12 student communication endpoints on `http://localhost:4000`.
- **Static & security audit:** Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `console.log`, `TODO`/`FIXME`, or direct `axios` calls in production code.
- **Lint / Typecheck / Build:** `eslint` (0 errors), `tsc --noEmit` (0 errors), `next build` (57/57 static pages).
- **Pending live authenticated QA (outside this environment):** Browser E2E workflows A–E with controlled test student/CRM accounts (multi-institute switching, announcement audience snapshot visibility/exclusion, automatic reminder scheduler outputs, preference persistence & delivery suppression, `> 99` unread badge overflow, cross-student isolation).
