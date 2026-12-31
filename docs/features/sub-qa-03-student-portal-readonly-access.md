# SUB-QA-03 — Student Portal Read-Only Subscription Access

- **Status:** Implemented; automated regression tests, lint, typecheck, and production build pass. Live authenticated multi-state browser verification with isolated backend fixtures remains pending.
- **Branch:** `feat/sub-qa-03-student-portal-readonly-access`
- **Contract authority:** Backend SUB-BE-13 and the synchronized Student Portal context contract in [`student-auth-and-context.md`](../api/student-auth-and-context.md).
- **Scope:** Student Portal runtime only. No backend, CRM, website, or database change.

## Implemented behavior

- Institute discovery and context Zod schemas validate `access_mode` and `restriction_reason` and strip unknown commercial fields; context accepts `full` or `read_only`, while discovery also accepts `denied`. Types continue to infer from the schemas.
- `features/institutes/access.ts` and `useActiveInstituteContext()` expose `accessMode`, `restrictionReason`, `canRead`, `isWritable`, `isAccessDenied`, `isAccessLoading`, and `isAccessUnresolved` derived only from a matching, validated active context and settled institute transition. Unresolved/transitioning states fail closed for restricted mutations.
- The shared shell displays one compact, student-friendly `Limited access` notice only when `context.access_mode === "read_only"` and the transition is settled. It does not expose commercial plan names, prices, renewal dates, or expiry details.
- Denied-access error states display student-friendly copy without commercial subscription phrasing, and hide the "Choose Another Institute" button when no alternative eligible institute exists.
- Assignment submission and upload controls are disabled in read-only mode with student-friendly copy. In-flight uploads are aborted when writable access is lost. `useSubmitAssignmentMutation` enforces the access check before dispatch and refetches institute context on `SUBSCRIPTION_READ_ONLY`.
- Competitive exam and practice start/resume hooks enforce the access check. Fixed `ExamStartDialog` so the Start/Resume button (not Cancel) is disabled in read-only mode, and disabled the Practice completion view's "Attempt Again" button in read-only mode.
- Existing attempt pages remain readable; question edits, answer saves, and submit controls lock in read-only mode. `submitAttempt` checks `isWritableRef.current` after awaiting in-flight saves to avoid stale-closure submissions.
- `SUBSCRIPTION_READ_ONLY` maps distinctly as `Limited access` across `mapAssignmentError`, `mapSubmissionError`, `mapAttemptError`, and `mapPracticeError`. Other `401`, `403`, `404`, network, and `503 ENTITLEMENT_LOOKUP_FAILED` errors remain distinct.
- Communication preference updates (`PATCH /v1/student/institutes/:instituteId/communication-preferences`), permitted notification actions, account-security actions, and logout remain available in read-only mode.

## Verification

- `npx --yes tsx --test features/institutes/subscription-access.test.ts features/notifications/*.test.ts` — **PASS (60/60 tests, 25 suites, 0 failed, 0 skipped)**.
- `npm run typecheck` — **PASS**.
- `npm run lint` — **PASS (0 errors, 0 warnings)**.
- `npm run build` — **PASS (57/57 routes generated)**.
- No database command or live authenticated browser session with full/read-only/denied/restore fixtures was executed in this run.

## Acceptance notes and limits

- Read-only reads remain available through existing route/query behavior.
- No grace period is added for assignment, exam, or practice mutations.
- Backend authorization remains authoritative; a state change after the last successful context fetch is handled by the backend response and a context refetch.
- Live authenticated browser verification across full, read-only, denied, multi-institute switching, and access-restoration fixtures remains outstanding against an isolated backend environment.
