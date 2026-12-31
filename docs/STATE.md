# Project State

**Snapshot:** SUB-QA-03 read-only subscription behavior is implemented and passes frontend lint, typecheck, and build. Evidence is in [`features/sub-qa-03-student-portal-readonly-access.md`](./features/sub-qa-03-student-portal-readonly-access.md). SUB-QA-02 contract audit remains in [`features/sub-qa-02-student-portal-subscription-audit.md`](./features/sub-qa-02-student-portal-subscription-audit.md). COM-QA-03 completed as PARTIAL on 2026-12-28; evidence remains in [`features/com-qa-03-student-portal-communication-e2e.md`](./features/com-qa-03-student-portal-communication-e2e.md).

## Workflow status

- **Foundation:** READY — Next.js/React, TypeScript, Tailwind, providers, API client and UI primitives are configured.
- **Architecture:** READY — project architecture and API contracts are documented.
- **Design system:** READY — tokens, components and design gallery are implemented.
- **Backend API contracts:** SYNCHRONIZED against `studentconnect-backend` `dev` at `2e40330` (SP-BE-01–SP-BE-21, including SP-BE-15 practice lifecycle completion).
- **Current focus:** SUB-QA-03 consumes backend `access_mode` / `restriction_reason`, shows institute-scoped read-only status, and guards assignment/exam/practice mutations while preserving the communication preference exception.

## Feature implementation snapshot

SP-02 auth/context, SP-03 shell, SP-04 dashboard aggregate integration (with practice progress/discovery, backend-scoped notifications, and entitlement-aware hiding), and SP-05 read-only student profile and Code128 digital ID card integration (`GET .../profile`, `GET .../id-card`) with account-security APIs are implemented. Later module API clients and live authenticated browser verification remain outstanding.

## API documentation

Start at [`docs/api/README.md`](./api/README.md). It links the verified route contracts and readiness matrix. Practice start/resume, answer saving, submission/scoring, retry and review are implemented in backend `dev`; the SP-BE-21 blocker is resolved. Announcements and student receipt downloads remain unsupported.

Subscription access for institute discovery/context is documented in [`api/student-auth-and-context.md`](./api/student-auth-and-context.md) and audited in [`features/sub-qa-02-student-portal-subscription-audit.md`](./features/sub-qa-02-student-portal-subscription-audit.md). Frontend Zod schemas now retain backend access fields as documented in SUB-QA-03.

SUB-QA-03 implementation and verification are documented in [`features/sub-qa-03-student-portal-readonly-access.md`](./features/sub-qa-03-student-portal-readonly-access.md).

## Remaining verification and integration needs

- Re-run COM-QA-03 outstanding live checks listed in its report, including responsive layout, read mutations, controlled announcement details, and cross-student isolation.
- Continue remaining Student Portal module integration and verification, including multi-institute context switching, active/revoked/replaced ID cards, and CRM reception scanner verification.
- Configure the deployed Student Portal origin in backend `CORS_ORIGINS` for credentialed refresh-cookie requests.

## Do not touch

- Protected workflow files, append-only decision log entries, and the archived design reference remain governed by existing project instructions.
