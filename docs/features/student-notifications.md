# SP-17 — Student Notifications

**Status:** Implemented (Connected to SP-BE-19 student notification APIs)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`), SP-04 (`docs/features/student-dashboard.md`)
**API Contract Source:** [`docs/api/student-notifications.md`](../api/student-notifications.md)

## Overview

Implements the centralized student Notification Center (`/notifications`), live header notification bell dropdown (`NotificationBellMenu`), sidebar unread badge synchronization, and dashboard notification integration using actual SP-BE-19 endpoints.

## API Endpoints Integrated

- `GET /v1/student/notifications` (`institute_id`, `category`, `read_status`, `limit`, `offset`)
- `GET /v1/student/notifications/unread-count` (`institute_id`)
- `PATCH /v1/student/notifications/:notificationId/read` (`institute_id`)
- `POST /v1/student/notifications/read` (`{ notification_ids, institute_id }`)
- `POST /v1/student/notifications/read-all` (`institute_id`)

## Key Details

- All mutations pass the selected `institute_id` so mark-as-read / mark-all-as-read operations never affect unrelated institutes.
- Mutation success invalidates both `notificationsQueryKeys.root(authId, instituteId)` and `dashboardQueryKeys.notifications` / `notificationUnreadCount` so header, sidebar, dashboard, and notification center stay synchronized.
- Categories displayed in filters are strictly scoped to the backend's 21 emitted `notification_type` values and filtered by active institute entitlements (`academic.enabled`, `fees.enabled`).
- Resource links resolve strictly to internal Student Portal routes using validated UUIDs from `action_data` (zero arbitrary external redirects).
- No WebSocket infrastructure, push/email/SMS delivery, or backend modifications were introduced.
