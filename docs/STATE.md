# Project State

**Snapshot:** Student Portal frontend code remains unchanged in this documentation synchronization task. Validate against the repository before consequential work.

## Workflow status

- **Foundation:** READY — Next.js/React, TypeScript, Tailwind, providers, API client and UI primitives are configured.
- **Architecture:** READY — project architecture and API contracts are documented.
- **Design system:** READY — tokens, components and design gallery are implemented.
- **Backend API contracts:** SYNCHRONIZED against `studentconnect-backend` `dev` at `2e40330` (SP-BE-01–SP-BE-21, including SP-BE-15 practice lifecycle completion).
- **Current focus:** SP-04 dashboard and SP-05 profile/ID card API integrations completed; resume remaining modules (SP-06–SP-18).

## Feature implementation snapshot

SP-02 auth/context, SP-03 shell, SP-04 dashboard aggregate integration (with practice progress/discovery, backend-scoped notifications, and entitlement-aware hiding), and SP-05 read-only student profile and Code128 digital ID card integration (`GET .../profile`, `GET .../id-card`) with account-security APIs are implemented. Later module API clients and live authenticated browser verification remain outstanding.

## API documentation

Start at [`docs/api/README.md`](./api/README.md). It links the verified route contracts and readiness matrix. Practice start/resume, answer saving, submission/scoring, retry and review are implemented in backend `dev`; the SP-BE-21 blocker is resolved. Announcements and student receipt downloads remain unsupported.

## Remaining verification and integration needs

- Implement/align the remaining Student Portal module API clients and TypeScript types (SP-06–SP-18).
- Run live authenticated browser checks with test student accounts, including multi-institute context switching, active/revoked/replaced ID cards, and CRM reception scanner verification.
- Configure the deployed Student Portal origin in backend `CORS_ORIGINS` for credentialed refresh-cookie requests.

## Do not touch

- Protected workflow files, append-only decision log entries, and the archived design reference remain governed by existing project instructions.
