# Project State

**This is a snapshot of NOW, not project history. Keep it short.**

> `STATE.md` is a navigation snapshot. Validate it against the actual repository before consequential work. It does not override code, approved decisions, or architecture documentation.

## Workflow Status

- **Foundation:** READY (Stage 2 complete on `chore/project-setup`; Standard Foundation dependencies, directory structure, `lib/`, providers, neutral theme tokens, `Toaster`, and `ThemeModeSwitcher` configured and verified)
- **Architecture:** READY (Project-specific architecture defined against `studentconnect-backend` @ `f6a01a4`; missing student API contracts explicitly marked `[PENDING BACKEND CONTRACT]`)
- **Design System:** NOT READY (Stage 3 pending — `docs/DESIGN.md`, `/design-system` showcase, and final root preview)
- **Active Branch:** `chore/project-setup`
- **Current Task:** Project / Code Setup (Stage 2)
- **Current Phase:** Stage 2 complete — ready for Stage 3 (`Set up the design system.`)
- **Human Approval Required:** NO (for Stage 3 design system setup); YES (for backend student API additions / BE-15 decisions in `studentconnect-backend`)
- **Blocked:** NO for Stage 3 frontend design system; YES for authenticated API-backed product features until `/v1/auth/student/*` and missing student-facing endpoints are implemented in `studentconnect-backend`.

## Foundation

**Status:** Ready

Next.js `16.5.3` / React `19.3.1` / Tailwind CSS v4 (`@tailwindcss/turbopack: 4.3.3`) / TypeScript `5` with root-level `app/` layout (`@/*` → `./*`). Installed and configured Standard Foundation libraries (`axios`, `@tanstack/react-query`, `zustand`, `zod`, `react-hook-form`, `@hookform/resolvers`, `next-themes`, `lucide-react`, `sonner`, `date-fns`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`, `@base-ui/react`, `shadcn@4.24.1`), `components.json` (`base-nova`), `.env.example`, `lib/env.ts`, `lib/http.ts`, `lib/query-client.ts`, `lib/utils.ts`, `types/api.ts`, `config/site.ts`, `AppProviders` (`ThemeProvider`, `QueryProvider`, `Toaster`), and minimal `ThemeModeSwitcher` on `/`. No product features implemented.

## What's Done / In Progress / Next

| Feature / Stage | Status | Branch | Doc | Note |
| --- | --- | --- | --- | --- |
| Project Understanding (Stage 1) | Completed | `chore/project-setup` | `docs/PROJECT.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` | Scope, architecture, decisions `[001]`–`[004]`, and verified backend API availability matrix populated |
| Project / Code Setup (Stage 2) | Completed | `chore/project-setup` | `docs/ARCHITECTURE.md`, `docs/CHANGELOG.md` | Foundation libs, directory structure, HTTP/Query/Env/Theme/Toaster plumbing configured; `typecheck`, `lint`, `build`, and SSR smoke test pass |
| Design System (Stage 3) | Next | `chore/project-setup` | `docs/DESIGN.md` | Configure design tokens, `/design-system` showcase, and minimal root brand preview |
| Student Auth & Institute Context | Planned (First Feature — Backend Blocked) | TBD | `features/student-auth-institute-context.md` | First product feature after Stage 3; requires backend `/v1/auth/student/*` & institute branding contract |

## Current Focus

Completed Stage 2 (Project / Code Setup) on branch `chore/project-setup`. Ready for Stage 3 (`Set up the design system.`).

## Next

1. Run Stage 3: **Design System** (`Set up the design system.`) — clarify whether to align with `studentconnect-crm`'s visual tokens or provide a custom Student Portal reference.
2. In parallel (in `studentconnect-backend`): resolve `BE-15` product decisions, implement `/v1/auth/student/*` token issuance + multi-institute discovery/switch, institute branding endpoint, student CORS origin, and fix `GET /v1/student/achievements` multi-institute scoping.
3. First product feature once `PROJECT READY` and backend auth contract is delivered: **`student-auth-institute-context`**.

## Do NOT Touch / Already Locked

- `docs/WORKFLOW.md`, `docs/AI_RULES.md`, `docs/features/_TEMPLATE.md` (protected workflow files)
- `docs/DECISIONS.md` `[001]`–`[004]` (append-only decision log)
- Root-level App Router directory convention (`app/`, `@/*` → `./*`)

## Blockers

- **Backend student auth missing (blocks all authenticated features):** `studentconnect-backend` has `student_auth` / `student_auth_sessions` schema and `requireStudentAuth` middleware, but no `/v1/auth/student/*` routes, token issuance, password/activation/reset flows, or `STUDENT_*` env config.
- **Most student-facing APIs missing:** Only read-only practice discovery/progress/history/review, student notifications, finalized offline rankings, and achievements/consent are mounted. Missing: institute branding, dashboard, profile/digital ID card, courses/batches/timetables, holidays, attendance, fees/receipts, materials, assignments/submissions, offline exam schedules/results, formal performance, online competitive attempt engine, and practice attempt write APIs.
- **Known backend defects/dependencies:**
  - `GET /v1/student/achievements` omits `:instituteId` and uses `.maybeSingle()`, breaking for multi-institute student identities.
  - `studentconnect-backend` `BE-20` examination audit is `BLOCKED / NOT READY` (attempt engine, expiry worker, official result integration, load tests, and `BE-15` product approvals pending).
  - Shared file storage provider/policy is unapproved (blocks materials/assignments binary transfers and public student photos).
  - Backend `CORS_ORIGINS` must include the Student Portal dev/prod origin(s).
- **Interactive browser verification note:** `GET /` (`200`), `GET /does-not-exist` (`404`), and `ThemeModeSwitcher` SSR output were verified via `next start`; interactive Light/Dark/System clicking will be visually checked during Stage 3 (`/design-system`).
