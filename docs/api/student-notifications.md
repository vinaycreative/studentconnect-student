# Student Notifications

**Backend source:** `studentconnect-backend` `dev` at `2e40330`.

These are identity-wide routes: the authenticated student identity can have more than one institute membership. An optional `institute_id` filters operations to one authorized institute. Without it, results/actions cover eligible institute memberships. Records are filtered by ownership, membership and institute authorization, expiration, and applicable module entitlement before pagination or counts. Student Portal authentication is required. Success uses `{data:...}` and paginated list uses top-level `pagination`.

## Routes

| Method and route | Query/body | Response and behavior |
| --- | --- | --- |
| `GET /v1/student/notifications` | `institute_id` UUID optional; `category` 1–80 chars optional; `read_status=all\|read\|unread` (default `all`); `unread_only=true\|false`; `limit` 1–100 (default 30); `offset` ≥0 (default 0) | [`NotificationListResponse`](./student-notifications.md#request-and-response-types). Expired and unauthorized institute records are omitted before pagination. `unread_only=true` cannot be combined with `read_status=read`. |
| `GET /v1/student/notifications/unread-count` | Optional `institute_id`, `category` | [`NotificationUnreadCountResponse`](./student-notifications.md#request-and-response-types). |
| `PATCH /v1/student/notifications/:notificationId/read` | UUID path; optional `institute_id` query | `{data:{notification:{id:UUID,read_at:ISODateTime}}}`. Updates only an owned authorized, unexpired notification. |
| `POST /v1/student/notifications/read` | Strict body `{ "notification_ids":["<uuid>"], "institute_id":"<uuid>" }`; IDs 1–100, institute optional | `{data:{updated_count:number}}`; only eligible owned records in the selected institute (if provided) are changed. |
| `POST /v1/student/notifications/read-all` | Optional `institute_id` query | `{data:{updated_count:number}}`; affects unread, unexpired, authorized records only. |

Unknown query/body fields fail with `400 VALIDATION_ERROR`; malformed UUIDs are rejected. Typical failures are `401`, `404 NOTIFICATION_NOT_FOUND` for an inaccessible single record, and `500` module-specific notification errors. Fee and academic notification categories are independently filtered by their feature entitlements. No route accepts another student's ID.

Example:

```http
GET /v1/student/notifications?institute_id=8b05f173-9738-4dc7-bd91-6ed5bb3f010a&read_status=unread&limit=10&offset=0
Authorization: Bearer <student_access_jwt>
```

The API applies institute filtering before selecting recent records or calculating unread counts. The frontend should pass the selected institute when displaying institute-specific notifications; client-side filtering of a page is not equivalent. Announcements remain unsupported and are not notification records unless produced by existing notification business rules.

## Request and response types

The following shapes describe the mounted backend contract for this API group. Dates are serialized strings; fields may be nullable or lifecycle-dependent as shown.

```ts
export type UUID = string;
export type ISODate = string;
export type ISODateTime = string;
export type Money = string;
export type JsonObject = Record<string, unknown>;
export type ApiResponse<T> = { data: T };
export type PaginatedApiResponse<T> = { data: T; pagination: { total: number; limit: number; offset: number } };

export type StudentNotification = {
  id: UUID; institute_id: UUID; notification_type: string; title: string; message: string;
  action_data: JsonObject | null; read_at: ISODateTime | null; created_at: ISODateTime;
  expires_at: ISODateTime | null; category: string;
};

export type NotificationListResponse = PaginatedApiResponse<{ notifications: StudentNotification[] }>;

export type NotificationUnreadCountResponse = ApiResponse<{
  unread_count: number; institutes: Array<{ institute_id: UUID; unread_count: number }>;
}>;
```
