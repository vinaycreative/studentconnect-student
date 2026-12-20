# Decisions

This file records important product and technical decisions.

It is append-only. Never edit or delete an old decision.

## Rules

- Entries are sequential integers: `[000]`, `[001]`, `[002]`.
- Never reuse a number.
- If a decision changes, create a new entry.
- Mark the old decision `Superseded` and reference the new decision.
- Record Protected Changes and significant inferences that materially affect architecture, contracts, or scope.

## Entry Template

```text
## [NNN] — [Decision Title]

**Date:** [YYYY-MM-DD]

**Status:** Active

**Supersedes:** None

**Decision**

[What was decided.]

**Why**

[Why.]

**Rejected**

[What was considered and rejected, if meaningful.]

**Impact**

[Files, patterns, future constraints.]
```

## [001] — API Pattern Selection

**Date:** 2026-12-20

**Status:** Active

**Supersedes:** None

**Decision**

Use the existing separate Node.js + Express backend (`studentconnect-backend`, `/v1` API prefix, local default `http://localhost:4000/v1`) as the sole API and source of truth via Axios (`lib/http.ts`).

**Why**

StudentConnect is a multi-application SaaS platform where CRM, Student Portal, and Landing Page share a centralized backend, database, RLS rules, and domain logic. Reusing `studentconnect-backend` ensures a single source of truth for student eligibility, timing, grading, fees, attendance, and tenancy.

**Rejected**

Next.js API Routes or direct browser-to-Supabase database queries — would duplicate business logic, bypass centralized authorization/RLS rules, and diverge from CRM and backend contracts.

**Impact**

- `ARCHITECTURE.md` Project-Specific Architecture section updated.
- Feature `api.ts` files call `studentconnect-backend` through `lib/http.ts`.
- `NEXT_PUBLIC_API_BASE_URL` configures the API base URL.

## [002] — Independent Student Portal & Dedicated Student Auth Boundary

**Date:** 2026-12-20

**Status:** Active

**Supersedes:** None

**Decision**

Build `studentconnect-student` as an independent Next.js application strictly separated from `studentconnect-crm`, authenticating exclusively through the dedicated `student_auth` boundary (`studentconnect:student-auth` JWT issuer, `actor_type: 'student'`) and student-facing backend APIs.

**Why**

Students and institute staff have fundamentally different permissions, UX (mobile-first self-service vs. desktop administrative workflows), and security boundaries. The backend already isolates `student_auth` from `institute_auth` and `platform_auth` JWTs.

**Rejected**

Embedding the Student Portal inside `studentconnect-crm` or calling CRM `/v1/institutes/:instituteId/*` staff endpoints with student sessions — violates product isolation and security boundaries.

**Impact**

- No runtime code coupling or shared package dependency with `studentconnect-crm`.
- Student-facing endpoints must be added to `studentconnect-backend` where currently missing (starting with `/v1/auth/student/*`).
- Multi-institute student identity linking (`uq_students_institute_auth_id`) must be respected in auth state, institute switching, and TanStack Query cache keys.

## [003] — Separate Formal Examination Results from Practice Performance

**Date:** 2026-12-20

**Status:** Active

**Supersedes:** None

**Decision**

Keep formal examinations (offline and online competitive exams, official results, rankings, rewards, achievements) strictly separate from practice tests (repeated attempts, practice accuracy/progress, immediate feedback) across feature modules, routes, navigation, query keys, and UI metrics.

**Why**

Product principle requires that formal examination results are never diluted or confused with practice test performance. The backend also maintains distinct lifecycle, visibility, ranking, and achievement rules (`purpose = 'practice'` excluded from rankings and achievements).

**Rejected**

Unified exams/performance view combining formal grades and practice scores into one average or timeline.

**Impact**

- Separate `features/examinations/` and `features/practice/` modules and routes.
- `features/performance/` displays official academic performance only; practice analytics live in `features/practice/`.

## [004] — Preserve Root-Level Next.js App Router Layout

**Date:** 2026-12-20

**Status:** Active

**Supersedes:** None

**Decision**

Preserve the existing root-level `app/` directory and `@/*` → `./*` TypeScript path alias instead of moving code into `src/`.

**Why**

The initial Next.js 16.5.3 scaffold already uses root-level `app/` with clean config, and `studentconnect-crm` uses the exact same root-level layout (`app/`, `components/`, `features/`, `lib/`, `hooks/`, `config/`). Preserving it avoids churn and aligns with `AI_RULES.md` ("Preserve valid existing configuration").

**Rejected**

Migrating the scaffold into `src/app/` — unnecessary restructuring without technical benefit and diverges from the sibling CRM repository.

**Impact**

- Stage 2 foundation setup creates `features/`, `components/ui/`, `components/common/`, `lib/`, `hooks/`, `store/`, `config/`, and `types/` at repository root.
- `ARCHITECTURE.md` documents the root-level layout.
