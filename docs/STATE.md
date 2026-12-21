# Project State

**Snapshot:** Student Portal frontend code remains unchanged in this documentation synchronization task. Validate against the repository before consequential work.

## Workflow status

- **Foundation:** READY — Next.js/React, TypeScript, Tailwind, providers, API client and UI primitives are configured.
- **Architecture:** READY — project architecture and API contracts are documented.
- **Design system:** READY — tokens, components and design gallery are implemented.
- **Backend API contracts:** SYNCHRONIZED against `studentconnect-backend` `dev` at `2e40330` (SP-BE-01–SP-BE-21, including SP-BE-15 practice lifecycle completion).
- **Current focus:** Resume Student Portal API integration across SP-02–SP-18. SP-04 dashboard and SP-05 profile/ID card APIs are available.

## Feature implementation snapshot

SP-02 auth/context and SP-03 shell are implemented. SP-04 currently calls context, practice progress/discovery and notifications; it does not call the dashboard aggregate, and notification calls need `institute_id` plus backend unread-count integration. SP-05 currently uses context/basic identity and account-security APIs; it does not call the extended profile or ID-card routes. Later module API clients and live authenticated verification remain outstanding.

## API documentation

Start at [`docs/api/README.md`](./api/README.md). It links the verified route contracts and readiness matrix. Practice start/resume, answer saving, submission/scoring, retry and review are implemented in backend `dev`; the SP-BE-21 blocker is resolved. Announcements and student receipt downloads remain unsupported.

## Remaining verification and integration needs

- Wire and verify dashboard aggregation, profile fields and active digital ID card handling against their documented contracts.
- Implement/align the remaining Student Portal module API clients and TypeScript types; no frontend code was changed during this docs task.
- Run live authenticated browser checks with test student accounts, including multi-institute context switching.
- Configure the deployed Student Portal origin in backend `CORS_ORIGINS` for credentialed refresh-cookie requests.

## Do not touch

- Protected workflow files, append-only decision log entries, and the archived design reference remain governed by existing project instructions.
