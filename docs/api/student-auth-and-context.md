# Student Authentication, Sessions & Institute Context

**Backend source:** `studentconnect-backend` `dev` at `2e40330` (SP-BE-01–SP-BE-21 integrated). This is the contract for mounted routes under `/v1/auth/student` and `/v1/student`.

**Subscription contract source:** backend SUB-BE-13 and SUB-QA-01B on `dev`. Student institute discovery/context expose student-safe access state only; owner billing data is not part of these responses.

## Common request and response rules

- Private requests use `Authorization: Bearer <student-access-token>`. Access tokens are student-scoped and cannot authenticate institute or platform APIs.
- Paths use the exact backend route shown below. Institute context is selected in the URL path; do not send `X-Institute-Id` or a client-selected `student_id` as an authorization substitute.
- Successful responses are wrapped in `{ "data": ... }`. Errors are `{ "error": { "code": "...", "message": "..." } }`.
- Request schemas reject invalid or missing fields with `400 VALIDATION_ERROR`.
- There is no public student registration, separate switch-token API, phone-number login, or dedicated all-session revocation route (password reset revokes all sessions).

## Account activation and initial password

Institute staff create the pending account through the CRM account-management API. That operation is documented in the CRM repository's `docs/api/students.md`. The Student Portal does not provision or link accounts itself.

**POST `/v1/auth/student/activate`** — public, rate-limited, no bearer token.

```json
{
  "token": "<activation-credential>",
  "password": "A-long-student-password"
}
```

`token` is at least 20 characters; `password` is 10–128 characters. The initial credential expires after 24 hours and is single-use. Success returns `200 { "data": { "activated": true } }`; activation does not create a session. Continue to login with the issued login code or verified email and chosen password.

Errors: `400 ACTIVATION_INVALID` for unknown, expired, or used credential; `400 VALIDATION_ERROR` for invalid input; `429 RATE_LIMIT_EXCEEDED` when limited.

## Login and token lifecycle

### Login

**POST `/v1/auth/student/login`** — public, rate-limited.

```json
{
  "identifier": "SC7A9E...",
  "password": "A-long-student-password"
}
```

`identifier` is a login code or email (trimmed, 1–320 characters). Email login is accepted only after email verification. Phone login is not supported. Password must be nonempty and at most 128 characters for login.

Response `200`:

```json
{
  "data": {
    "access_token": "<student-jwt>",
    "token_type": "Bearer",
    "expires_in": 900,
    "refresh_token": "<opaque-refresh-token>",
    "session": {
      "id": "<session-uuid>",
      "expires_at": "2027-01-19T12:00:00.000Z"
    },
    "account": {
      "id": "<student-auth-uuid>",
      "login_code": "SC7A9E...",
      "email": "student@example.com"
    }
  }
}
```

The backend also sets the refresh cookie described below. `401 INVALID_CREDENTIALS` covers unknown identifier, wrong password, inactive account, or unverified email. `429 RATE_LIMIT_EXCEEDED` is possible.

### Refresh and rotation

**POST `/v1/auth/student/refresh`** — no bearer token. Use either the JSON token or the cookie:

```json
{ "refresh_token": "<opaque-refresh-token>" }
```

If `refresh_token` is omitted, the backend reads the `sc_student_refresh` cookie. Success `200` returns the same token fields as login except `account`, sets a newly rotated cookie, and invalidates the submitted refresh credential. The default refresh lifetime is 30 days. An expired, revoked, or invalid credential returns `401 INVALID_SESSION`; replay of a previously consumed credential returns `401 REFRESH_REUSE_DETECTED` and revokes active sessions.

### Cookie, CORS and CSRF

The refresh cookie defaults to `sc_student_refresh` and has `HttpOnly`, `SameSite=Lax`, path `/v1/auth/student`, 30-day max age, and `Secure` in production. Cookie name can be changed with backend `STUDENT_REFRESH_COOKIE_NAME`.

For cross-origin cookie requests, configure the exact Student Portal origin in backend `CORS_ORIGINS`; requests must use credentials so the browser stores/sends the cookie. When refresh uses the cookie, the backend additionally requires an `Origin` header exactly matching an entry in `CORS_ORIGINS`, otherwise `403 CSRF_ORIGIN_REJECTED`. A JSON-body `refresh_token` does not use this ambient-cookie Origin check. CORS configuration is deployment-owned; an unconfigured origin cannot use credentialed cross-origin requests. Do not expose refresh tokens in URLs or logs.

### Logout and sessions

**POST `/v1/auth/student/logout`** — bearer required, no body. Revokes the current session and clears the refresh cookie. Returns `200 { "data": { "logged_out": true } }`.

**GET `/v1/auth/student/sessions`** — bearer required. Returns all sessions for the current identity, newest first:

```json
{
  "data": {
    "sessions": [
      {
        "id": "<session-uuid>",
        "ip_address": "127.0.0.1",
        "user_agent": "...",
        "created_at": "...",
        "last_used_at": null,
        "expires_at": "...",
        "revoked_at": null
      }
    ]
  }
}
```

`last_used_at` can be null; revoked and expired sessions remain in the list.

**DELETE `/v1/auth/student/sessions/:sessionId`** — bearer required; `sessionId` must be a UUID. Revokes only a session owned by the authenticated identity. Returns `200 { "data": { "revoked": true } }`, including if no active matching session was found. This route does not clear the current browser cookie; use logout for the current session.

## Authenticated identity

**GET `/v1/auth/student/me`** — bearer required.

```json
{
  "data": {
    "auth_id": "<student-auth-uuid>",
    "memberships": [
      {
        "id": "<student-profile-uuid>",
        "institute_id": "<institute-uuid>",
        "student_code": "STU-001",
        "first_name": "Asha",
        "last_name": "Rao",
        "status": "active"
      }
    ]
  }
}
```

Only active student profiles are returned. Institute names, branding, and portal eligibility are returned by institute discovery.

## Password change and recovery

### Change password

**POST `/v1/auth/student/change-password`** — bearer required.

```json
{
  "current_password": "Current-long-password",
  "new_password": "New-long-password"
}
```

New password must be 10–128 characters. Success returns `200 { "data": { "changed": true } }`. The current session stays active; other sessions are revoked atomically. Wrong current password returns `401 INVALID_CREDENTIALS`.

### Verified-email recovery

**POST `/v1/auth/student/forgot-password`** — public, rate-limited.

```json
{ "email": "student@example.com" }
```

Email must be valid and at most 320 characters. The route always returns `200 { "data": { "sent": true } }` to avoid account enumeration. A message is sent only for a matching verified email. The reset credential expires after one hour.

**POST `/v1/auth/student/reset-password`** — public, rate-limited.

```json
{
  "token": "<single-use-reset-credential>",
  "password": "New-long-password"
}
```

Token is at least 20 characters; password is 10–128 characters. Success returns `200 { "data": { "reset": true } }`. The credential is consumed once and all active sessions are revoked atomically. Invalid, expired, or reused credential returns `400 RESET_INVALID`.

Institute-assisted recovery is a CRM endpoint and returns a credential for this same reset route. It is unavailable for shared identities and for identities with verified email. Therefore a shared identity without verified email has no recovery path through current APIs; another approved proof/recovery channel is not implemented.

## Institute discovery and context

### Discover memberships

**GET `/v1/student/institutes`** — bearer required.

```json
{
  "data": {
    "institutes": [
      {
        "institute_id": "<institute-uuid>",
        "institute_name": "Example Institute",
        "logo_url": "https://.../logo.png",
        "student_id": "<institute-student-profile-uuid>",
        "student_code": "STU-001",
        "membership_status": "active",
        "portal_access_eligible": true,
        "access_mode": "full",
        "restriction_reason": null
      }
    ]
  }
}
```

This can include active or restricted linked profiles. `portal_access_eligible` is true for eligible `full` and `read_only` memberships; it is false for `denied`, inactive/restricted profiles, inactive institutes, or entitlement lookup failure. `access_mode` is `full`, `read_only`, or `denied`; `restriction_reason` is `INSTITUTE_SUBSCRIPTION_EXPIRED` for `read_only` and otherwise `null`. An empty membership set returns an empty array. Discovery does not grant access to context by itself.

### Resolve or switch context

**GET `/v1/student/institutes/:instituteId/context`** — bearer required; `instituteId` must be a UUID. Switching institute means requesting this route with another listed `institute_id`; there is no state-changing switch endpoint. Backend resolves the student profile from the authenticated identity plus institute ID. Never accept a client-supplied student or branch ID as proof of membership.

Response `200`:

```json
{
  "data": {
    "institute": {
      "id": "<institute-uuid>",
      "name": "Example Institute",
      "timezone": "Asia/Kolkata",
      "branding": {
        "logo_url": "https://.../logo.png",
        "primary_color": "#123456",
        "secondary_color": "#234567",
        "accent_color": "#345678"
      }
    },
    "student": {
      "id": "<institute-student-profile-uuid>",
      "student_code": "STU-001",
      "first_name": "Asha",
      "last_name": "Rao",
      "photo_url": null
    },
    "enrollments": [
      {
        "enrollment_id": "<enrollment-uuid>",
        "enrollment_code": "ENR-001",
        "status": "active",
        "course": { "id": "<uuid>", "code": "MATH", "name": "Mathematics", "status": "active" },
        "branch": { "id": "<uuid>", "code": "MAIN", "name": "Main", "status": "active" },
        "batches": [
          {
            "assignment_id": "<assignment-uuid>",
            "roll_number": "R-01",
            "batch": { "id": "<uuid>", "code": "B1", "name": "Morning", "status": "active" }
          }
        ]
      }
    ],
    "entitlements": [
      { "feature_key": "student_portal.enabled", "is_enabled": true, "limit_value": null, "unlimited": false }
    ],
    "access_mode": "full",
    "restriction_reason": null
  }
}
```

Only active and on-hold enrollments are included. Batch assignments are included when their date range contains the institute-local current date. Branding is allow-listed to logo URL and the three color fields; private institute settings are not returned. Entitlements are restricted to `student_portal.enabled`, `academic.enabled`, `fees.enabled`, and `website.enabled` when present in the effective subscription snapshot.

`access_mode` is `full` for active eligible access, `read_only` after trial/paid access expires while institute and membership remain active, and `denied` when Student Portal access is unavailable. `restriction_reason` is `INSTITUTE_SUBSCRIPTION_EXPIRED` only for `read_only`, and `null` for `full`. In `read_only`, authorized student reads remain available and subscription-guarded mutations return `403 SUBSCRIPTION_READ_ONLY`. `PATCH /v1/student/institutes/:instituteId/communication-preferences` is the self-service preference exception. In `denied`, context resolution is rejected instead of returning a denied context payload.

Context errors:

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid `instituteId` |
| 401 | `UNAUTHENTICATED`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `SESSION_INVALID`, `SESSION_REVOKED`, `SESSION_EXPIRED`, `ACCOUNT_DISABLED`, `MEMBERSHIP_INACTIVE` | Missing/invalid student authentication, session, account, or all active memberships |
| 403 | `STUDENT_MEMBERSHIP_RESTRICTED` | This institute's student profile is inactive/restricted |
| 403 | `INSTITUTE_UNAVAILABLE` | Institute is not active |
| 403 | `SUBSCRIPTION_REQUIRED` | Institute business operations are not enabled |
| 403 | `STUDENT_PORTAL_DISABLED` | Effective subscription does not enable Student Portal |
| 403 | `FEATURE_NOT_ENTITLED` | A full-access institute does not enable a required academic or fees entitlement |
| 404 | `STUDENT_MEMBERSHIP_NOT_FOUND` | Identity is not linked to this institute |
| 500 | `STUDENT_CONTEXT_LOOKUP_FAILED` | Context records could not be loaded |
| 503 | `ENTITLEMENT_LOOKUP_FAILED` | Subscription entitlement service could not verify access |

Read-only mutation errors use `403 SUBSCRIPTION_READ_ONLY` with the message `Your institute's subscription has expired. You currently have read-only access.` This is distinct from membership restriction, institute unavailability, missing subscription/portal entitlement, and ordinary authorization errors.

The global student authentication identity can be linked to separate institute-specific student profiles. Restricting one profile does not disable another active membership, although student-authenticated routes require at least one active membership globally.

## Common authentication and rate-limit errors

Private endpoints can return `401 INVALID_TOKEN` (missing/malformed/wrong student token or session lookup failure), `401 TOKEN_EXPIRED`, `401 SESSION_INVALID`, `401 SESSION_REVOKED`, `401 SESSION_EXPIRED`, `401 ACCOUNT_DISABLED`, or `401 MEMBERSHIP_INACTIVE`. Student tokens must use the student issuer and claims; staff/platform tokens are not accepted.

Login, refresh, activation, forgot-password, and reset-password use an in-process rate limit of 10 requests per IP and route per 15 minutes. Excess requests return `429 RATE_LIMIT_EXCEEDED` with `Retry-After`. Deployments with multiple API processes need shared rate-limit infrastructure for cluster-wide enforcement; the current implementation is per process.

## Not available

- Public student registration or email/phone identity auto-linking.
- Phone login, student switch endpoint, student profile edit APIs, or an all-session revoke route.
- Institute-assisted recovery for shared identities; especially no current recovery option for a shared identity without verified email.
- Student Portal write APIs for academics, fees, or other product areas beyond the implemented authentication, membership/context, and existing explicitly documented read APIs.

## Request and response types

The following shapes describe the mounted backend contract for this API group. Dates are serialized strings; fields may be nullable or lifecycle-dependent as shown.

```ts
export type ApiError = {
  error: { code: string; message: string };
};

export type ApiResponse<T> = { data: T };

export type PaginatedApiResponse<T> = {
  data: T;
  pagination: { total: number; limit: number; offset: number };
};

export type UUID = string;

export type ISODate = string; // YYYY-MM-DD

export type ISODateTime = string; // RFC 3339 / ISO timestamp

export type Money = string; // decimal, e.g. "1200.00"

export type JsonObject = Record<string, unknown>;

export type StudentLoginRequest = { identifier: string; password: string };

export type StudentActivateRequest = { token: string; password: string };

export type StudentRefreshRequest = { refresh_token?: string };

export type StudentChangePasswordRequest = { current_password: string; new_password: string };

export type StudentForgotPasswordRequest = { email: string };

export type StudentResetPasswordRequest = { token: string; password: string };

export type StudentSession = {
  id: UUID; ip_address: string | null; user_agent: string | null;
  created_at: ISODateTime; last_used_at: ISODateTime | null;
  expires_at: ISODateTime; revoked_at: ISODateTime | null;
};

export type StudentTokenResponse = ApiResponse<{
  access_token: string; token_type: "Bearer"; expires_in: number; refresh_token: string;
  session: { id: UUID; expires_at: ISODateTime };
}>;

export type StudentLoginResponse = ApiResponse<StudentTokenResponse["data"] & {
  account: { id: UUID; login_code: string; email: string | null };
}>;

export type StudentMeResponse = ApiResponse<{
  auth_id: UUID;
  memberships: Array<{ id: UUID; institute_id: UUID; student_code: string;
    first_name: string; last_name: string; status: string }>;
}>;

export type StudentSessionsResponse = ApiResponse<{ sessions: StudentSession[] }>;

export type StudentInstituteDiscoveryResponse = ApiResponse<{ institutes: Array<{
  institute_id: UUID; institute_name: string; logo_url: string | null;
  student_id: UUID; student_code: string; membership_status: string;
  portal_access_eligible: boolean;
  access_mode: "full" | "read_only" | "denied";
  restriction_reason: "INSTITUTE_SUBSCRIPTION_EXPIRED" | null;
}> }>;

export type StudentInstituteContextResponse = ApiResponse<{
  institute: { id: UUID; name: string; timezone: string; branding: Branding };
  student: { id: UUID; student_code: string; first_name: string; last_name: string; photo_url: string | null };
  enrollments: Array<{
    enrollment_id: UUID; enrollment_code: string; status: string;
    course: Pick<Course, "id" | "code" | "name"> | null;
    branch: Branch | null;
    batches: Array<{ assignment_id: UUID; roll_number: string | null; batch: Batch | null }>;
  }>;
  entitlements: Array<{ feature_key: string; is_enabled: boolean; limit_value: number | null; unlimited: boolean }>;
  access_mode: "full" | "read_only";
  restriction_reason: "INSTITUTE_SUBSCRIPTION_EXPIRED" | null;
}>;

export type AuthActionResponse =
  | ApiResponse<{ activated: true }>
  | ApiResponse<{ logged_out: true }>
  | ApiResponse<{ revoked: true }>
  | ApiResponse<{ changed: true }>
  | ApiResponse<{ sent: true }>
  | ApiResponse<{ reset: true }>;
```

## Context, profile and ID card

```ts
```
