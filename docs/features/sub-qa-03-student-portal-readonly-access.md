# SUB-QA-03 — Student Portal Read-Only Subscription Access

- **Status:** Implemented; frontend lint, typecheck, and production build pass.
- **Branch:** `feat/sub-qa-03-student-portal-readonly-access`
- **Contract authority:** Backend SUB-BE-13 and the synchronized Student Portal context contract in [`student-auth-and-context.md`](../api/student-auth-and-context.md).
- **Scope:** Student Portal runtime only. No backend, CRM, website, or database change.

## Implemented behavior

- Institute discovery and context Zod schemas now validate `access_mode` and `restriction_reason`; context accepts `full` or `read_only`, while discovery also accepts `denied`. Types continue to infer from the schemas.
- The active institute context exposes `isWritable`, derived only from a matching, validated active context in `full` mode and a settled institute transition.
- A compact shared shell notice identifies read-only institute access. It is shown on normal pages and attempt pages, and hidden during institute switching. It does not display owner billing or plan details.
- Assignment submission and upload controls are unavailable in read-only mode. In-flight uploads are aborted when writable access is lost. Submission/upload hooks also enforce the access check before dispatch.
- Competitive exam and practice start/resume hooks enforce the access check. Existing attempt pages remain readable; question edits, answer saves, and submit controls are locked in read-only mode. Attempt mutations still use backend authorization.
- `SUBSCRIPTION_READ_ONLY` has a distinct student-facing error mapping. When the backend returns it after a stale full-access context, the client refetches institute context so the shell and actions update. Other `401`, `403`, `404`, network, and entitlement errors are not reclassified as subscription expiry.
- Communication preference updates remain available; that exception is not blocked by the new write guard.

## Verification

- `npm run typecheck` — PASS.
- `npm run lint` — PASS.
- `npm run build` — PASS; all 57 routes generated.
- No frontend test script is defined in `package.json`; no database or live authenticated integration run was performed.

## Acceptance notes and limits

- Read-only reads remain available through existing route/query behavior.
- No grace period is added for assignment, exam, or practice mutations.
- Backend authorization remains authoritative; a state change after the last successful context fetch is handled by the backend response and a context refetch.
- Student Portal client behavior was verified through static checks, not a live backend/browser session with full/read-only/restore fixtures.
