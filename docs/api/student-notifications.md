# Student Notifications

**Status:** `PARTIAL` (all 5 endpoints mounted with RLS policies, blocked by missing student auth login and multi-institute scoping gaps)

**Backend Source:**
- `src/modules/academic/exam-attempts/student-notifications.routes.ts`
- `supabase/migrations/20261217200003_be17_exam_notifications.sql`
- `supabase/migrations/20261217200004_be17_exam_notification_triggers.sql`
- `supabase/migrations/20261217200010_be19_student_achievements.sql` (trigger for `student_achievement_verified`)

---

## Authorization & RLS

All routes are mounted under `/v1/student/notifications`, require `requireStudentAuth`, and execute with `userDb(req.studentAuth.accessToken)`.

Database RLS on `public.institute_notifications`:
- `SELECT`: permitted when `student_id IS NOT NULL` and a matching `public.students` row satisfies `s.auth_id = auth.uid()`.
- `UPDATE (read_at)`: column-level grant only on `read_at`, scoped to the student's own linked `students` rows.
- No `INSERT` or `DELETE` grants for `authenticated` / `anon`.

---

## Endpoints

### 1. List Notifications

`GET /v1/student/notifications`

- **Query Parameters (strict Zod schema):**

| Param | Type | Default | Constraints |
|---|---|---|---|
| `limit` | int | `30` | `1..100` |
| `offset` | int | `0` | `>= 0` |
| `unread_only` | `'true' \| 'false'` | `'false'` | String enum (not boolean coercion) |

- **Ordering:** `created_at DESC` (no secondary tiebreaker in query).
- **Response (`200`):**
  ```json
  {
    "data": {
      "notifications": [
        {
          "id": "uuid",
          "institute_id": "uuid",
          "notification_type": "practice_test_available | online_exam_published | exam_scheduled | results_published | student_achievement_verified",
          "title": "string",
          "message": "string",
          "action_data": {
            "resource_type": "academic_exam | student_achievement",
            "resource_id": "uuid",
            "action": "view"
          },
          "read_at": "iso-datetime | null",
          "created_at": "iso-datetime",
          "expires_at": "iso-datetime | null"
        }
      ]
    },
    "pagination": { "total": 12, "limit": 30, "offset": 0 }
  }
  ```
- **Errors:** `400 VALIDATION_ERROR`, `401`, `500 NOTIFICATIONS_LIST_FAILED`.

### 2. Unread Count

`GET /v1/student/notifications/unread-count`

- **Response (`200`):** `{ "data": { "unread_count": 3 } }`
- **Errors:** `401`, `500 NOTIFICATIONS_COUNT_FAILED`.

### 3. Mark One Notification Read

`PATCH /v1/student/notifications/:notificationId/read`

- **Params:** `notificationId` (UUID)
- **Behavior:** Sets `read_at = now()` unconditionally (overwrites prior `read_at` if already read).
- **Response (`200`):** `{ "data": { "notification": { "id": "uuid", "read_at": "iso-datetime" } } }`
- **Errors:** `400 VALIDATION_ERROR`, `401`, `404 NOTIFICATION_NOT_FOUND`, `500 NOTIFICATION_UPDATE_FAILED`.

### 4. Bulk Mark Notifications Read

`POST /v1/student/notifications/read`

- **Body (strict Zod schema):** `{ "notification_ids": ["uuid"] }` (`min 1`, `max 100`).
- **Behavior:** Updates only unread rows (`read_at IS NULL`) owned by the authenticated student.
- **Response (`200`):** `{ "data": { "updated_count": 2 } }`
- **Errors:** `400 VALIDATION_ERROR`, `401`, `500 NOTIFICATION_UPDATE_FAILED`.

### 5. Mark All Notifications Read

`POST /v1/student/notifications/read-all`

- **Body:** None.
- **Behavior:** Marks **all** unread notifications across **all linked institutes** as read.
- **Response (`200`):** `{ "data": { "updated_count": 5 } }`
- **Errors:** `401`, `500 NOTIFICATION_UPDATE_FAILED`.

---

## Notification Events Currently Emitted

| `notification_type` | Trigger | `action_data` |
|---|---|---|
| `practice_test_available` | Practice exam scheduled/published | `{ resource_type: 'academic_exam', resource_id, action: 'view' }` |
| `online_exam_published` | Online competitive exam scheduled/published | `{ resource_type: 'academic_exam', resource_id, action: 'view' }` |
| `exam_scheduled` | Offline exam scheduled | `{ resource_type: 'academic_exam', resource_id, action: 'view' }` |
| `results_published` | Official exam results published | `{ resource_type: 'academic_exam', resource_id, action: 'view' }` |
| `student_achievement_verified` | Student achievement inserted | `{ resource_type: 'student_achievement', resource_id, action: 'view' }` |

`action_data` is a navigation pointer only; it does not grant authorization.

---

## Gaps & Multi-Institute Caveats

1. **No institute filter or scoping:** All 5 endpoints operate across **all** institutes linked to `auth.uid()`. `read-all` marks notifications read across every institute at once. If the Student Portal displays per-institute notifications, the frontend must filter by `notification.institute_id` (and should request backend `:instituteId` or `?institute_id=` support before exposing "Mark all read" inside a single institute context).
2. **`expires_at` ignored:** Neither list nor `unread-count` excludes rows where `expires_at <= now()`.
3. **Missing triggers:** No reminders, exam reschedule/cancel notices, practice completion notices, assignment notices, fee/receipt reminders, or attendance alerts exist yet.
4. **No auth or live tests:** Blocked on `/v1/auth/student/*` and zero authenticated integration tests.
