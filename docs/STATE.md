# Project State

**This is a snapshot of NOW, not project history. Keep it short.**

> `STATE.md` is a navigation snapshot. Validate it against the actual repository before consequential work. It does not override code, approved decisions, or architecture documentation.

## Workflow Status

- **Foundation:** READY (Standard Foundation dependencies, directory structure, `lib/`, providers, `Toaster`, and `ThemeModeSwitcher` configured and verified)
- **Architecture:** READY (Project-specific architecture defined against `studentconnect-backend` @ `f6a01a4`; missing student API contracts explicitly marked `[PENDING BACKEND CONTRACT]`)
- **Design System:** READY (`docs/DESIGN.md` derived from `design/system/student-portal-reference.jpg`; exact color tokens incl. `--primary-wash`/`--purple-soft`/`--teal-soft`/`--surface-subtle`, `BrandWave`, tuned `shadcn/ui` primitives, `/` wave preview, and `/design-system` 10-frame gallery built; interactive Chrome click check blocked by missing Chrome `DevToolsActivePort`)
- **Project Status:** **PROJECT READY** (ready for product features as student-facing backend contracts become available)
- **Active Branch:** `dev`
- **Current Task:** SP-05 — Student Profile & Digital ID Card
- **Current Phase:** Implemented and static verified (`typecheck`, `lint`, `build`); basic profile, academic enrollments, change password, active sessions, theme, institute switching, and logout are wired to real APIs. Extended profile details and Digital Student ID Card barcode/QR rendering remain blocked on missing student-facing backend endpoints.
- **Human Approval Required:** NO (for SP-05 frontend).
- **Blocked:** Live authenticated student E2E verification requires test student credentials and Chrome remote debugging (`DevToolsActivePort` missing). Extended profile (`GET /v1/student/institutes/:instituteId/profile`), digital ID card (`GET /v1/student/institutes/:instituteId/id-card`), persisted ID card code format config, and CRM scanner verification remain blocked on backend APIs per `docs/features/student-profile-id-card.md`.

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
| Student Dashboard (SP-04) | Implemented (Static Verified; Live Auth E2E Blocked) | `feature/student-dashboard` | `docs/features/student-dashboard.md` | Compact mobile-first `/home` dashboard using cached institute context, `practice-tests`, `practice-progress` (strictly labeled Practice), client-filtered `notifications` (`instituteScoped: true`), honest unavailable states for missing APIs (schedule, attendance, assignments, official exams, fees, announcements), entitlement gating, independent error/retry/loading/empty states |
| Student Profile & Digital ID Card (SP-05) | Implemented (Static Verified; Extended Profile/ID Card APIs Blocked) | `feature/student-profile-id-card` | `docs/features/student-profile-id-card.md` | `/profile` experience with real basic identity, academic enrollments & batches, honest CR80 Digital ID Card preview (no fake codes/tokens), read-only extended profile placeholders, live change-password form (`POST /auth/student/change-password`), global active sessions list/revoke (`GET`/`DELETE /auth/student/sessions`), theme, institute switcher, and logout |

## Current Focus

Completed **SP-02** through **SP-05** on `dev` (student auth & institute context, responsive application shell, student dashboard, and student profile/digital ID card preview + account security).

## Next

1. Run live authenticated browser E2E verification across SP-02–SP-05 using real multi-course and multi-institute student credentials (and Chrome remote debugging).
2. In `studentconnect-backend`: add missing student-facing APIs (profile, digital ID card + persisted barcode format config, timetables/lectures/holidays, attendance, fees/installments/receipts, assignments, materials, offline exam schedules/results, announcements), resolve `BE-15` product decisions, fix `GET /v1/student/achievements` multi-institute/RLS bugs, and add institute scoping + expiry filtering to `/v1/student/notifications`.
3. Wire remaining dashboard/profile/module sections as those student-facing backend contracts become available.

## Do NOT Touch / Already Locked

- `docs/WORKFLOW.md`, `docs/AI_RULES.md`, `docs/features/_TEMPLATE.md` (protected workflow files)
- `docs/DECISIONS.md` `[001]`–`[004]` (append-only decision log)
- `design/system/student-portal-reference.jpg` (archived Stage 3 reference)
- Root-level App Router directory convention (`app/`, `@/*` → `./*`)

## Blockers

- **Missing student-facing APIs (most non-auth modules):** Student auth, session management, and institute discovery/context are mounted (`READY`), and read-only practice tests/progress, notifications, finalized offline rankings, and achievements/consent are `PARTIAL`. Missing: extended student profile, digital ID card (+ persisted Code 128 / QR / both format config), timetables/lectures/holidays, attendance, fees/installments/receipts, materials, assignments/submissions, offline exam schedules/results, formal performance, online competitive attempt engine, announcements, and practice attempt write APIs.
- **Known backend defects/dependencies:**
  - `GET /v1/student/achievements` omits `:instituteId` and uses `.maybeSingle()`, breaking multi-institute identities with `500`; `!inner` joins also lack student RLS policies and return `[]`.
  - `GET /v1/student/notifications` lacks `:instituteId` scoping and `expires_at` filtering (dashboard filters client-side per page).
  - `studentconnect-backend` `BE-20` examination audit is `BLOCKED / NOT READY` (attempt engine, expiry worker, official result integration, load tests, and `BE-15` product approvals pending).
  - Shared file storage provider/policy is unapproved (blocks materials/assignments binary transfers and public student photos).
  - Backend `CORS_ORIGINS` must include Student Portal dev/prod origin(s) for credentialed cookie refresh.
- **Verification note:** Static checks (`typecheck`, `lint`, `build`) and SSR route checks pass. Live authenticated browser E2E verification and CRM ID card scanner verification remain blocked on real student credentials, backend ID card endpoint, and Chrome remote debugging (`DevToolsActivePort` missing).
