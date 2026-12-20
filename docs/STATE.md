# Project State

**This is a snapshot of NOW, not project history. Keep it short.**

> `STATE.md` is a navigation snapshot. Validate it against the actual repository before consequential work. It does not override code, approved decisions, or architecture documentation.

## Workflow Status

- **Foundation:** NOT STARTED (Stage 1 complete; ready for Stage 2 Project / Code Setup)
- **Architecture:** READY (Project-specific architecture defined against `studentconnect-backend` @ `f6a01a4`; missing student API contracts explicitly marked `[PENDING BACKEND CONTRACT]`)
- **Design System:** NOT READY (Stage 3 pending)
- **Active Branch:** `main` (docs-only Stage 1; feature/setup branches required before code changes)
- **Current Task:** Project Understanding (Stage 1)
- **Current Phase:** Stage 1 complete — awaiting Stage 2 (`Set up the project.`)
- **Human Approval Required:** NO (for Stage 2 foundation setup); YES (for backend student API additions / BE-15 decisions in `studentconnect-backend`)
- **Blocked:** NO for Stage 2/3 frontend setup; YES for authenticated API-backed product features until `/v1/auth/student/*` and missing student-facing endpoints are implemented in `studentconnect-backend`.

## Foundation

**Status:** Not Started

Clean Next.js `16.5.3` / React `19.3.1` / Tailwind CSS v4 (`@tailwindcss/turbopack: 4.3.3`) / TypeScript `5` scaffold with root-level `app/` layout (`@/*` → `./*`). No foundation libraries (`shadcn/ui`, `axios`, `@tanstack/react-query`, `zustand`, `zod`, `react-hook-form`, `next-themes`, `lucide-react`, `sonner`, `date-fns`) are installed yet.

## What's Done / In Progress / Next

| Feature / Stage | Status | Branch | Doc | Note |
| --- | --- | --- | --- | --- |
| Project Understanding (Stage 1) | Completed | `main` | `docs/PROJECT.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` | Scope, architecture, decisions `[001]`–`[004]`, and verified backend API availability matrix populated |
| Project / Code Setup (Stage 2) | Next | TBD | `docs/ARCHITECTURE.md` | Install foundation libraries and configure `lib/`, providers, theme, and root folder structure |
| Design System (Stage 3) | Pending | TBD | `docs/DESIGN.md` | Configure design tokens, `/design-system` showcase, and minimal root preview |
| Student Auth & Institute Context | Planned (First Feature — Backend Blocked) | TBD | `features/student-auth-institute-context.md` | First product feature after Stage 3; requires backend `/v1/auth/student/*` & institute branding contract |

## Current Focus

Completed Stage 1 (Project Understanding) by auditing `studentconnect-student`, `studentconnect-backend` (`dev` @ `f6a01a4`), and `studentconnect-crm` conventions. Populated `PROJECT.md`, `ARCHITECTURE.md`, `DECISIONS.md`, and `STATE.md`.

## Next

1. Run Stage 2: **Project / Code Setup** (`Set up the project.`).
2. Run Stage 3: **Design System** (`Set up the design system.`) — clarify whether to align with `studentconnect-crm`'s visual tokens or provide a custom Student Portal reference.
3. In parallel (in `studentconnect-backend`): resolve `BE-15` product decisions, implement `/v1/auth/student/*` token issuance + multi-institute discovery/switch, institute branding endpoint, student CORS origin, and fix `GET /v1/student/achievements` multi-institute scoping.
4. First product feature once `PROJECT READY` and backend auth contract is delivered: **`student-auth-institute-context`**.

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
- **Stage 1 setup decisions needed before/during Stage 2–3:**
  - Local dev port for Student Portal (e.g., `http://localhost:3001` if CRM runs on `3000`).
  - Whether Student Portal should share `studentconnect-crm`'s design tokens/primitives (`base-nova` + `Geist` + OKLCH) or follow a distinct Student Portal design reference (`design/screens/`).
