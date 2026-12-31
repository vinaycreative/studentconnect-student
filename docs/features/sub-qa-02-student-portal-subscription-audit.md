# SUB-QA-02 — Student Portal API Documentation Synchronization & Subscription Audit

- **Status:** Audit and documentation synchronization complete; runtime implementation intentionally unchanged.
- **Branch:** `feat/sub-qa-02-student-portal-subscription-audit`
- **Scope:** Student Portal repository only. Backend authority checked against `dev` SUB-BE-13, SUB-QA-01B, `src/middleware/student-institute-context.middleware.ts`, and `src/modules/auth/student/student-portal.routes.ts`.
- **Verification boundary:** SUB-QA-01B's backend test evidence is cited as backend evidence. It is not evidence that the Student Portal frontend subscription lifecycle has been implemented or integration-tested.

## A. Executive status

Backend subscription behavior is clear and student-safe. The Student Portal has institute discovery/context, institute-isolated query keys and request staleness controls, feature gates, and API wrappers for the relevant read and write operations. It does not yet retain the backend's `access_mode` and `restriction_reason` in its Zod schemas/types, has no central subscription read-only state, and does not centrally prevent subscription-restricted mutations. Therefore expired-subscription UI and client-side fail-closed behavior are not implemented. Backend authorization remains authoritative and rejects restricted writes.

Documentation now records the exact discovery/context access fields, common access behavior and the `communication-preferences` exception. Existing feature contracts remain the source for each module's data schema and route lifecycle.

## B. Architecture inspected

- Next.js App Router pages are under `app/(app)`, `app/(portal)`, and `app/(auth)`; module code lives under `features/<module>`.
- API calls use `lib/http.ts`; Zod parsing is in feature `schema.ts` files; React Query hooks and key factories own server state/cache; Zustand holds auth and institute selection state.
- Institute discovery/context wrappers: `features/institutes/api.ts`; contracts: `features/institutes/schema.ts` and `types.ts`; keys/hooks: `query-keys.ts`, `hooks/use-institute-context.ts`; transitions: `context-manager.ts`, institute store, and `components/layout/student-app-shell.tsx`.
- `lib/http.ts` captures institute ID/epoch, aborts on institute transition, rejects stale responses/retries, and enforces URL institute equality. Query keys include auth ID and institute ID; the shell keys module subtrees by institute ID and purges old institute data on switching.
- `components/layout/entitlement-gate.tsx` gates feature entitlements. There is no shared subscription access-mode gate/banner, and the `EntitlementGate` only reads an entitlement and institute identity.
- There are no `src/` or top-level `tests/` trees; feature-local tests include communication API tests. Package scripts are `lint`, `typecheck`, and `build`.

## C. Contract synchronization and discrepancy

The backend's successful discovery object includes `access_mode: "full" | "read_only" | "denied"` and `restriction_reason: "INSTITUTE_SUBSCRIPTION_EXPIRED" | null`, in addition to `portal_access_eligible`. A successful context object includes `access_mode: "full" | "read_only"` and the same nullable reason. `denied` is an error state at context resolution, not a successful context response. `read_only` memberships remain eligible for reads.

Current frontend Zod objects `studentInstituteMembershipSchema` and `studentInstituteContextSchema` omit both fields. Because Zod object parsing strips unknown keys by default, the client discards backend access state. Frontend types infer from those schemas and consequently omit it too. Documentation has been corrected to the backend contract; the SUB-QA-03 plan below identifies the necessary frontend schema/type change.

The backend error envelope is `{error:{code,message}}`. Context errors include `400 VALIDATION_ERROR`; authentication `401` codes; `403 STUDENT_MEMBERSHIP_RESTRICTED`, `INSTITUTE_UNAVAILABLE`, `SUBSCRIPTION_REQUIRED`, `STUDENT_PORTAL_DISABLED`, and (for full mode with a missing module entitlement) `FEATURE_NOT_ENTITLED`; `404 STUDENT_MEMBERSHIP_NOT_FOUND`; `500 STUDENT_CONTEXT_LOOKUP_FAILED`; and `503 ENTITLEMENT_LOOKUP_FAILED`. Read-only guarded mutations return `403 SUBSCRIPTION_READ_ONLY` with the student-safe backend message. These are not interchangeable. Ordinary resource-level `403` or `404` must retain their own meaning.

## D. Access modes and transitions

| Backend condition | Discovery | Context | Reads | Mutations |
|---|---|---|---|---|
| Active trial/paid, active institute and membership, portal enabled | `full`, eligible `true`, reason `null` | `full`, reason `null` | Allowed within route/module authorization | Allowed within route authorization |
| Expired trial/paid or ended cancelled subscription; institute and membership active | `read_only`, eligible `true`, reason `INSTITUTE_SUBSCRIPTION_EXPIRED` | `read_only`, same reason | Authorized student reads remain available | Guarded mutations fail `403 SUBSCRIPTION_READ_ONLY`; no grace period |
| Active subscription but Student Portal disabled | `denied`, eligible `false`, reason `null` | Rejected `403 STUDENT_PORTAL_DISABLED` | Rejected | Rejected |
| No valid subscription/business operations unavailable | `denied`, eligible `false`, reason `null` | Rejected `403 SUBSCRIPTION_REQUIRED` | Rejected | Rejected |
| Inactive institute | `denied`, eligible `false` | Rejected `403 INSTITUTE_UNAVAILABLE` | Rejected | Rejected |
| Inactive/restricted student membership | `denied`, eligible `false` | Rejected `403 STUDENT_MEMBERSHIP_RESTRICTED` | Rejected | Rejected |
| Membership not linked to identity | Not listed | Rejected `404 STUDENT_MEMBERSHIP_NOT_FOUND` | Rejected | Rejected |
| Entitlement lookup fails | `denied`, eligible `false` in discovery | `503 ENTITLEMENT_LOOKUP_FAILED` | Treat as unavailable/retryable; never infer expiry | Treat as unavailable/retryable |
| Network, auth or unexpected failure | Discovery/context error | Error; no access mode inferred | Preserve existing error classification; never display expired state from failure alone | Fail closed while request preconditions are unresolved |

Restore is a fresh discovery/context fetch after backend access changes. Once the backend returns `full`, clear the read-only state, refresh affected queries and permit guarded actions. A failed refresh must not be interpreted as either expired or restored.

## E. Student operation matrix

Every institute-scoped operation below requires the normal student identity, active membership/institute, and route entitlements. `read_only` preserves the listed reads. The backend's route guard, not HTTP verb alone, decides which writes are rejected.

| Student area | Read operations in read-only | Mutations in read-only | Current frontend coverage / notes |
|---|---|---|---|
| Dashboard | Dashboard aggregate; profile/context | None | Dashboard API/hook exists; dashboard can include independently disabled academic/fees summaries. |
| Profile and digital ID | Profile, ID card | No student profile edit route. Change password, session list/revoke are auth-account security routes, not institute subscription mutations. | Existing profile/account APIs. Keep account-security availability separate from institute read-only; verify backend guard for each auth route in implementation. |
| Courses, batches, timetable | Courses, batches, schedules/timetables, lectures, holidays | None | Learn APIs/hooks are reads. |
| Attendance | Overview, daily, lecture and breakdown reads | None | Attendance APIs/hooks are reads. |
| Fees and receipts | Summary, agreements/detail, installments, payments/history, receipts/detail/download where supported, adjustments, refunds | No payment initiation route exists in this portal contract | Institute fee balances are student data; do not describe them as SaaS subscription charges. Receipt route coverage is documented in the fees API contract. |
| Materials and files | Material list/detail and authorized signed academic file download | No student material upload route | Existing materials API. Backend academic file reads remain available in read-only. |
| Assignments | List/detail, submission history/detail, existing submission files | Create submission; upload/replace submission files | `POST .../academic-assignments/:assignmentId/submissions` and `PUT .../academic-assignments/:assignmentId/submission-files` are rejected. No grace period; preserve server-side saved state and show backend error. |
| Competitive examinations | List/detail, attempt/history/result/review reads where permitted | Start/resume, save answers, submit | Start `POST .../exams/:examId/attempts`; answer `PUT .../attempts/:attemptId/answers/:questionId`; submit `POST .../attempts/:attemptId/submit` are rejected. No grace period; do not imply an in-progress attempt can finish. |
| Practice tests | List/detail, progress/history/review reads where permitted | Start/resume, save answers, submit | Same lifecycle as documented in `docs/api/student-practice-tests.md`; start/answer/submit mutations are rejected. No grace period. |
| Notifications | List, unread count, detail/announcement reads, effective communication availability and preferences | Mark one/bulk notifications read; patch communication preferences | Read markers are student-scoped communication state; confirm/read behavior is distinct from subscription-protected academic writes. `PATCH /v1/student/institutes/:instituteId/communication-preferences` is explicitly allowed in read-only. Do not block it based solely on `PATCH`. |
| Announcements | List/detail/attachment URL if route supported | No student publishing mutation | Backend SUB-BE-13 lists announcement reads, but Student Portal docs note announcement support is partial/unsupported in some areas. Follow exact route readiness docs and do not invent records or endpoints. |

Assignment submission mutation lifecycle, including attachment operations, is described in `docs/api/student-institute-apis.md` and `docs/features/assignments-submissions.md`. Exam/practice attempt lifecycle and visibility remain governed by their existing API docs. The user-facing behavior must not promise a grace period.

## F. Minimal SUB-QA-03 implementation plan

Implementation is intentionally deferred from this audit. Make the smallest frontend change that consumes backend state and applies it to protected actions.

| File/symbol | Current state | SUB-QA-03 change | Required evidence |
|---|---|---|---|
| `features/institutes/schema.ts`: `studentInstituteMembershipSchema`, `studentInstituteContextSchema` | Both omit access state; unknown response fields are stripped | Add exact enums and nullable restriction reason; context schema permits `full`/`read_only`; discovery permits all three modes | Schema parsing tests for each mode, nullability, and malformed values |
| `features/institutes/types.ts`: membership/context types | Inferred and therefore omit access state | Inferred types update through schemas; avoid duplicate hand-written contract | Typecheck and API parse tests |
| `features/institutes/api.ts`, `hooks/use-institute-context.ts`, `store.ts` | Parse and retain context but no current access mode | Trace parsed mode through active institute context; do not persist duplicated server state beyond established context owner | Discovery, context, switch and restore tests |
| `components/layout/student-app-shell.tsx`, `components/layout/entitlement-gate.tsx`, shared layout | Existing shell/switching and feature entitlement gate; no subscription status UI | Add compact read-only status in shared shell and a shared mutation guard/disabled action pattern. Keep all read pages mounted. Do not create plan/pricing/upgrade flow. | full/read-only/restore and responsive shell checks |
| Mutation entry points: assignment submission/file uploader; exam/practice start, answer save, submit; notification preference patch | Calls use React Query mutation hooks and backend errors; no central access-mode policy | Disable/block only backend-restricted operations when read-only; leave preference patch available; preserve normal server authorization/error fallback | Every mutation represented in operation matrix; no reliance on verb-only blocking |
| `lib/http.ts` + normalized error consumers | Institute epoch/staleness protections exist; generic HTTP error parsing exists | Retain these protections. Map `SUBSCRIPTION_READ_ONLY` distinctly; never remap generic `403`, `401`, `404`, network, or `503` to expired | Error-mapping tests and stale institute response test |
| Feature docs and state | API docs synchronized by SUB-QA-02 | Update implementation docs only after code lands; add explicit tests/results and state | Regression test + lint/typecheck/build |

No backend/CRM/website change or new endpoint is needed for the client work described here. Before implementation, inspect each feature's existing components/hooks and preserve backend authority: client guards improve UX but are not authorization.

## G. UI recommendations

- Show one compact, persistent, read-only notice in the shared authenticated shell for `read_only`, near the institute identity/primary content boundary. State that institute access is read-only and identify the institute; avoid repeated banners on every page.
- Keep navigation and read pages available. Mark restricted actions disabled with a short reason and accessible explanation; still handle `SUBSCRIPTION_READ_ONLY` from the server in case state changes after load.
- During loading or institute switching, use the existing transition state and avoid showing the previous institute's access notice. Do not show an expired notice for auth, network, or entitlement lookup errors.
- On restored `full` context, remove the notice and re-enable eligible actions after refreshed authoritative context.
- Keep the shell responsive and compact. Do not show SaaS pricing, subscription IDs/history, upgrade CTAs, or a modal/redesign.

## H. Privacy and data boundaries

Only `access_mode` and `restriction_reason` are needed for Student Portal UX. Do not expose owner name, plan name/prices, subscription/payment IDs, billing history, provider metadata, resource limits, internal override/ledger state, or subscription administration controls. Keep student institute fees/receipts clearly separate from the institute owner's SaaS subscription. Do not use a student-supplied ID or cached membership as authorization; backend identity + institute path resolution remains authoritative.

## I. Verification performed

- Confirmed clean task branch `feat/sub-qa-02-student-portal-subscription-audit` in the Student Portal repository before documentation changes.
- Read Student Portal AI rules, state, workflow, API docs, institute context code, HTTP client, shell, entitlement gate, and module file inventory.
- Compared the backend SUB-BE-13 and SUB-QA-01B documents with the current backend Student Portal routes and context middleware.
- Confirmed current Zod schemas omit the backend access state, and `api.ts` parses through those schemas.
- `npm run lint` — PASS; `npm run typecheck` — PASS; `npm run build` — PASS (57 routes generated).
- No database command or runtime test environment was used for this documentation-only task.

## J. Blockers and scope

No backend contract blocker. The main frontend gap is implementation work for SUB-QA-03: access fields currently get stripped and there is no central read-only state/action policy. This task changes documentation only. SUB-QA-01B is a backend test suite result and does not resolve or certify frontend behavior.
