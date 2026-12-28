# Student Portal API Contracts & Readiness

**Backend source of truth:** `studentconnect-backend` branch `dev`, merge `2e40330` (SP-BE-01–SP-BE-21 and SP-BE-15 practice lifecycle completion). Contracts are based on mounted Student routes, Zod schemas, middleware, services and integration coverage. Documentation does not make CRM routes into Student Portal APIs.

## Shared conventions

- Private calls use `Authorization: Bearer <student_access_jwt>`. Platform and institute tokens are separate and are not accepted by Student routes.
- Institute-scoped APIs use `/v1/student/institutes/:instituteId/...`; backend resolves the student profile from authenticated identity plus selected institute. Never pass `student_id` as authority.
- Identity-wide APIs include auth/session endpoints, achievement history/consent, and notifications. Public achievement showcase routes require no student token.
- Success uses `{data:...}`. Paginated results generally add `{pagination:{total,limit,offset}}`; public achievement pagination is inside `data`.
- Validation errors use `400 VALIDATION_ERROR`; authentication/context/entitlement and record visibility use `401`/`403`/`404` per route. Errors use `{error:{code,message}}`.
- Institute APIs enforce Student Portal access, institute/membership/subscription eligibility; academic and finance routes additionally enforce `academic.enabled` and `fees.enabled`. Dashboard optional modules are independently omitted/disabled when entitlement is absent.

## Contract documents

Request and response types are written in the matching module contract file beside its routes and rules. There is no cross-module type catalog.

| Coverage | Document |
| --- | --- |
| Student authentication, sessions, recovery, institute discovery/context | [student-auth-and-context.md](./student-auth-and-context.md) |
| Profile, digital ID card, dashboard, courses, batches, timetable, attendance, fees, materials, assignments, private files, performance | [student-institute-apis.md](./student-institute-apis.md) |
| Competitive/offline examination discovery, attempts, results and answer review | [student-examinations.md](./student-examinations.md) |
| Practice discovery, progress, history, start/resume/save/submit/retry/review | [student-practice-tests.md](./student-practice-tests.md) |
| Institute-scoped rankings/rewards; identity-wide achievements/consent; public showcase | [rankings-rewards-achievements.md](./rankings-rewards-achievements.md) |
| Notifications, announcements, personal preferences, consent status and student communication event coverage | [student-notifications.md](./student-notifications.md) |

## Frontend module API readiness matrix

This matrix maps Student Portal feature areas SP-02 through SP-18 to actual backend support. `Ready` means a student-facing contract is mounted; frontend wiring and live-user verification are separate.

| Student feature | Backend readiness | Contract coverage | Frontend integration correction / limitation |
| --- | --- | --- | --- |
| SP-02 Auth & institute context | Ready | Auth, sessions, recovery, institute list/context | Keep refresh cookie + bearer behavior; switch by context request. No client student ID. |
| SP-03 App shell/navigation | API-independent | Context and entitlement data | No dedicated shell endpoint. |
| SP-04 Dashboard | Ready | `GET .../dashboard` bounded aggregate | Replace client fan-out/placeholder states with aggregate where appropriate; retain module entitlement states. Recent visible announcements are available in the dashboard aggregate and announcement inbox APIs. |
| SP-05 Profile & digital ID | Ready | `GET .../profile`, `GET .../id-card` | Replace placeholder profile/ID data; handle `card:null`; render backend `barcode_format`/`barcode_value` (Code128 default). Profile is read-only. |
| SP-06 Courses, batches, schedules | Ready | Course/batch/timetable/lecture/holiday reads | Use actual lecture records for events; do not treat recurring timetable as generated lectures. |
| SP-07 Attendance | Ready | Summary, daily, lecture history | Keep daily visits and lecture attendance distinct; use backend null percentage for zero denominator. |
| SP-08 Fees | Ready | Summary, agreements, installments, payments, receipts, adjustments, refunds | Read-only. No student payment collection or receipt file-download route. |
| SP-09 Private files | Ready | Authorized file download URL | Request URL through backend with file type and parent record ID; signed URL expires in 60 seconds. |
| SP-10 Materials | Ready | Published material list/detail and attachment summaries | Use private-file endpoint for attachments; external resource links remain separate. |
| SP-11 Assignments | Ready | Discover/detail, own submissions, upload, submit/resubmit, feedback | No draft-save route; only returned work is resubmittable; upload raw octet stream with required headers. |
| SP-12 Exam discovery | Ready | Exam list/detail and availability | Practice tests use separate practice endpoints; do not infer exam availability client-side. |
| SP-13 Competitive attempts | Ready | Start/resume, attempt, answer save, submit, permitted review | Preserve `expected_version`; handle lifecycle conflicts and hidden answer fields. |
| SP-14 Practice tests | Ready | Full lifecycle plus progress/history/review | Prior missing-write blocker resolved. Keep scores separate from official results. |
| SP-15 Results & answer review | Ready | Official result list/detail and competitive review | Respect publication/closure visibility; practice review remains on practice APIs. |
| SP-16 Rankings, rewards, achievements | Ready | Published rankings/rewards; identity-wide achievement/consent | Achievements can span institutes; public showcase is a separate unauthenticated API. |
| SP-17 Academic performance | Ready | Overall/course/subject performance | Use backend aggregates; no duplicate frontend score calculations. |
| SP-18 Notifications & communication | Ready | Notification list/count/read operations, announcement list/detail/attachments, personal preferences, effective channel availability and own-contact consent status | Send selected `institute_id` for institute-specific notification UX. Filtering occurs before pagination/count. Announcement visibility follows publication-time audience snapshots; student consent is read-only. |

## Unsupported contracts and boundaries

- Student announcement list/detail and private attachment URL APIs are available. Visibility follows the publication-time recipient snapshot plus current active student membership, published status and expiry. No student read/acknowledgement API exists.
- Student profile editing, ID issuance/replacement, attendance marking, fee payment, receipt issuance/cancellation, assignment administration/evaluation, exam authoring, result publication and reward administration are not Student Portal APIs.
- No student receipt download endpoint exists. Do not expose CRM receipt URLs or construct public storage URLs.
- Assignment submission creation currently returns the RPC's persisted submission row, which includes fields absent from the student-facing submission detail projection (including `institute_id` and `evaluated_by`). The frontend should consume only documented student fields; backend should return an allowlisted projection for a consistent contract before treating this response as stable.
- CRM endpoints mounted under `/v1/institutes/...` and `/v1/students/...` are not valid Student Portal contracts.

## Readiness verdict

The SP-BE-21 practice attempt blocker is resolved on backend `dev`: practice start/resume, question delivery, answer save, submit/scoring, retries and progress are registered and covered by backend integration tests. The synchronized contracts are sufficient to resume Student Portal frontend development for SP-02–SP-18, including SP-04 dashboard and SP-05 profile/ID card. Frontend work can proceed using the documented allowlisted submission fields, while backend should normalize the assignment create response before that raw RPC shape is treated as a stable contract. Remaining frontend work includes integration and live authenticated verification with suitable student accounts. Deployment still needs the Student Portal origin in backend `CORS_ORIGINS` for cookie refresh.
