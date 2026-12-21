# Project State

**This is a snapshot of NOW, not project history. Keep it short.**

> `STATE.md` is a navigation snapshot. Validate it against the actual repository before consequential work. It does not override code, approved decisions, or architecture documentation.

## Workflow Status

- **Foundation:** READY (Standard Foundation dependencies, directory structure, `lib/`, providers, `Toaster`, and `ThemeModeSwitcher` configured and verified)
- **Architecture:** READY (Project-specific architecture defined against `studentconnect-backend` @ `f6a01a4`; missing student API contracts explicitly marked `[PENDING BACKEND CONTRACT]`)
- **Design System:** READY (`docs/DESIGN.md` derived from `design/system/student-portal-reference.jpg`; exact color tokens incl. `--primary-wash`/`--purple-soft`/`--teal-soft`/`--surface-subtle`, `BrandWave`, tuned `shadcn/ui` primitives, `/` wave preview, and `/design-system` 10-frame gallery built; interactive Chrome click check blocked by missing Chrome `DevToolsActivePort`)
- **Project Status:** **PROJECT READY** (ready for product features as student-facing backend contracts become available)
- **Active Branch:** `feature/student-auth-institute-context`
- **Current Task:** SP-03 — Application Shell & Navigation
- **Current Phase:** Implemented and static/SSR verified (`typecheck`, `lint`, `build`, and SSR route/redirect/viewport checks pass on `http://localhost:3001`); backend health (`:4000`) and CORS for `http://localhost:3001` now return `200`/`204`, while live authenticated browser verification is blocked by missing Chrome `DevToolsActivePort`.
- **Human Approval Required:** NO (for SP-03 frontend).
- **Blocked:** Live authenticated browser E2E verification requires Chrome remote debugging (`DevToolsActivePort` missing) and an authenticated student session. Most non-auth student-facing APIs remain missing/partial per `docs/api/README.md`.

## Foundation

**Status:** Ready

Next.js `16.5.3` / React `19.3.1` / Tailwind CSS v4 (`@tailwindcss/turbopack: 4.3.3`) / TypeScript `5` with root-level `app/` layout (`@/*` → `./*`). Configured Standard Foundation libraries, `components.json` (`base-nova`), `.env.example`, `lib/env.ts`, `lib/http.ts`, `lib/query-client.ts`, `lib/utils.ts`, `types/api.ts`, `config/site.ts`, `AppProviders` (`ThemeProvider`, `QueryProvider`, `Toaster`), `BrandLogo`, `ThemeModeSwitcher`, and tuned `shadcn/ui` primitives (`button`, `input`, `card`, `badge`, `progress`, `label`, `sonner`).

## What's Done / In Progress / Next

| Feature / Stage | Status | Branch | Doc | Note |
| --- | --- | --- | --- | --- |
| Project Understanding (Stage 1) | Completed | `chore/project-setup` | `docs/PROJECT.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` | Scope, architecture, decisions `[001]`–`[004]`, and verified backend API availability matrix populated |
| Project / Code Setup (Stage 2) | Completed | `chore/project-setup` | `docs/ARCHITECTURE.md`, `docs/CHANGELOG.md` | Foundation libs, directory structure, HTTP/Query/Env/Theme/Toaster plumbing configured and verified |
| Design System (Stage 3) | Completed (Static/SSR Verified) | `chore/project-setup` | `docs/DESIGN.md`, `docs/CHANGELOG.md` | Tokens (`Inter`, `#4F46E5`, `#16A34A`, `#D97706`, `#DC2626` + dark mode), 6 tuned UI primitives, `BrandLogo`, `/`, and `/design-system`; Chrome DevTools unavailable for live click check |
| Student Auth & Institute Context (SP-02) | Implemented (Static/SSR Verified; Live E2E Blocked) | `feature/student-auth-institute-context` | `docs/features/student-auth-institute-context.md` | Login, activation, forgot/reset password (+ `/student/*` aliases), in-memory access token + single-flight cookie refresh, protected routes, auto/manual institute selection, restricted handling, branding sync, cache isolation; `typecheck`/`lint`/`build`/SSR pass |
| Application Shell & Navigation (SP-03) | Implemented (Static/SSR Verified; Browser Check Blocked) | `feature/student-auth-institute-context` | `docs/features/application-shell-navigation.md` | Mobile-first responsive shell (bottom nav `< lg`, sidebar `>= lg`), minimal header with reserved notifications slot, Base UI account menu (theme, inline institute switcher, logout), entitlement-gated placeholders (`/home`, `/learn`, `/exams`, `/progress`, `/profile`), `/portal` → `/home` redirect, safe-area viewport, branding contrast fix |

## Current Focus

Completed **Stage 3: Design System** on `chore/project-setup`. `studentconnect-student` is now **`PROJECT READY`**.

## Next

1. Review/merge `chore/project-setup` into `main` when ready.
2. In parallel (in `studentconnect-backend`): resolve `BE-15` product decisions, implement `/v1/auth/student/*` token issuance + multi-institute discovery/switch, institute branding endpoint, student CORS origin, and fix `GET /v1/student/achievements` multi-institute scoping.
3. Start the first product feature on `feature/student-auth-institute-context` once the backend auth contract is ready (or build UI against approved contracts when defined).

## Do NOT Touch / Already Locked

- `docs/WORKFLOW.md`, `docs/AI_RULES.md`, `docs/features/_TEMPLATE.md` (protected workflow files)
- `docs/DECISIONS.md` `[001]`–`[004]` (append-only decision log)
- `design/system/student-portal-reference.jpg` (archived Stage 3 reference)
- Root-level App Router directory convention (`app/`, `@/*` → `./*`)

## Blockers

- **Backend student auth missing (blocks all authenticated features):** `studentconnect-backend` has `student_auth` / `student_auth_sessions` schema and `requireStudentAuth` middleware, but no `/v1/auth/student/*` routes, token issuance, password/activation/reset flows, or `STUDENT_*` env config.
- **Most student-facing APIs missing:** Only read-only practice discovery/progress/history/review, student notifications, finalized offline rankings, and achievements/consent are mounted. Missing: institute branding, dashboard, profile/digital ID card, courses/batches/timetables, holidays, attendance, fees/receipts, materials, assignments/submissions, offline exam schedules/results, formal performance, online competitive attempt engine, and practice attempt write APIs.
- **Known backend defects/dependencies:**
  - `GET /v1/student/achievements` omits `:instituteId` and uses `.maybeSingle()`, breaking for multi-institute student identities.
  - `studentconnect-backend` `BE-20` examination audit is `BLOCKED / NOT READY` (attempt engine, expiry worker, official result integration, load tests, and `BE-15` product approvals pending).
  - Shared file storage provider/policy is unapproved (blocks materials/assignments binary transfers and public student photos).
  - Backend `CORS_ORIGINS` must include the Student Portal dev/prod origin(s).
- **Verification note:** `typecheck`, `lint`, `build`, and `next start` HTTP/SSR/CSS token verification passed (`/` → `200`, `/design-system` → `200`, `/does-not-exist` → `404`). Live interactive browser click check could not connect to Chrome (`DevToolsActivePort` missing).
