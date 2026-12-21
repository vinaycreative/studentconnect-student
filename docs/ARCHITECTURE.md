# Architecture

This file is the single source of truth for the technical stack and boundaries.

## Standard Foundation

| Area           | Standard                                                                                                 |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Framework      | Next.js (App Router)                                                                                     |
| Language       | TypeScript                                                                                               |
| Routing        | Next.js App Router                                                                                       |
| Styling engine | Tailwind CSS v4                                                                                          |
| UI Components  | shadcn/ui                                                                                                |
| Theme          | Light / Dark / System via `next-themes` + shadcn/ui CSS variables                                        |
| Icons          | `lucide-react`                                                                                           |
| Fonts          | `next/font`                                                                                              |
| Images         | `next/image`                                                                                             |
| HTTP           | Axios (via `lib/http.ts`)                                                                                |
| Server state   | TanStack Query v5                                                                                        |
| Client state   | Zustand                                                                                                  |
| Validation     | Zod                                                                                                      |
| Forms          | React Hook Form + Zod                                                                                    |
| Toasts         | shadcn/ui Sonner                                                                                         |
| Dates          | `date-fns`                                                                                               |
| API pattern    | Next.js API Routes (small projects) / separate Node.js + Express (larger projects) — decided per project |

Do not hardcode package versions in this master template. Resolve compatible versions against the project's Next.js version.

## Data Flow

```text
Page / Component
      ↓
Feature Hook
      ↓
TanStack Query
      ↓
Feature API Service
      ↓
lib/http.ts
      ↓
Axios
      ↓
External API / Next.js API Route
```

Pages and components must never call Axios directly.

## Server-Side Data Flow

When API-backed server logic exists, use this boundary unless the project-specific architecture explicitly defines another pattern:

```text
API Route / Controller
      ↓
Authentication / Authorization
      ↓
Request Validation
      ↓
Service / Use Case
      ↓
Repository / Data Access
      ↓
Database / External Service
```

Keep route/controller code thin. Put reusable or materially complex business rules in service/use-case code.

## State Ownership

```text
React state
→ Local component state

Zustand
→ Shared client/application state

TanStack Query
→ Server/API state

localStorage / sessionStorage
→ Persistent non-sensitive client data

HTTP-only cookies / server session
→ Sensitive credentials, tokens, auth state
```

Do not duplicate server state in Zustand without a documented reason.

## Styling & Theme

Tailwind CSS v4 is the default styling system. shadcn/ui provides components and CSS-variable theming.

Every project supports Light, Dark, and System modes through `next-themes`.

Use semantic design tokens rather than raw colors.

## UI Defaults

- shadcn/ui for common primitives.
- `components/ui/` contains shadcn/ui primitives.
- `components/common/` contains custom shared UI not provided by shadcn/ui.
- Lucide React for icons.
- Next.js Image over `<img>`.
- shadcn/ui Sonner for notifications.

## Forms & Validation

Use React Hook Form + Zod for forms.

Use Zod at important runtime boundaries. Validate external, untrusted, or contract-sensitive API responses at runtime. Fully controlled internal contracts may use TypeScript types when the contract is guaranteed by the same codebase.

## Project Structure

```text
src/
├── app/
├── features/
│   └── <feature-name>/
│       ├── api.ts
│       ├── components/
│       ├── hooks/
│       ├── store.ts
│       ├── schema.ts
│       ├── types.ts
│       └── index.ts
├── components/
│   ├── ui/
│   └── common/
├── lib/
│   ├── http.ts
│   ├── query-client.ts
│   ├── env.ts
│   └── utils.ts
├── store/
├── hooks/
├── types/
└── styles/

design/
├── system/
└── screens/

docs/
├── DESIGN.md
└── ...
```

## Boundaries

- `app/` contains routes and thin page composition.
- Feature business logic belongs in `features/<feature-name>/`.
- Feature components are private.
- Feature API calls live in `api.ts`.
- `lib/` contains infrastructure.
- `components/ui/` contains shadcn/ui primitives.
- `components/common/` contains custom shared UI.

## Project-Specific Architecture

> Architecture boundaries remain current. Student API availability is synchronized with `studentconnect-backend` `dev` at `2e40330` in [`docs/api/README.md`](./api/README.md); use that contract index instead of this section for route status.

### Repository Layout Note

The existing `studentconnect-student` scaffold uses **root-level App Router directories** (`app/`, `public/`, path alias `@/*` → `./*` in `tsconfig.json`), matching the convention in `studentconnect-crm`. Preserve this root-level layout rather than migrating to `src/`:

```text
app/                # Next.js App Router pages, layouts, route groups
features/           # Feature-sliced modules (api.ts, components/, hooks/, store.ts, schema.ts, types.ts, index.ts)
components/
├── ui/             # shadcn/ui primitives
└── common/         # Shared custom UI & layout primitives
config/             # Static configuration (navigation, branding defaults)
lib/                # Infrastructure (env.ts, http.ts, query-client.ts, utils.ts)
hooks/              # Shared cross-feature hooks
store/              # Shared client-only Zustand stores (e.g., auth/institute context)
types/              # Shared TypeScript types
design/             # Design references (system/, screens/)
docs/               # Workflow and project documentation
```

### API pattern

Separate Node.js + Express backend: **`studentconnect-backend`** (REST API with `/v1` prefix; local default `http://localhost:4000/v1`, health check `/health`). Configured via `NEXT_PUBLIC_API_BASE_URL` in `lib/env.ts`.

No Next.js API Routes are used for business logic or database access.

### Feature folders

Feature folders own API clients, schemas, hooks and presentation for their domain. Backend route availability and frontend implementation status are tracked separately in [`docs/api/README.md`](./api/README.md). Practice remains separate from official examinations and performance.

### External services

- **`studentconnect-backend`** (Express 5 + TypeScript + Supabase Postgres) — Sole backend API and source of truth for auth, tenancy, data, eligibility, exam timing/evaluation, notifications, rankings, rewards, and achievements.
- No direct browser-to-Supabase SDK connection.
- Private academic attachments use the backend Supabase Storage foundation and short-lived signed URLs. Public student photo display is not part of the public achievement contract.
- Payment gateway: **None** (out of scope).

### Authentication

- **Boundary:** Dedicated **student authentication** (`student_auth` and `student_auth_sessions` tables, JWT issuer `studentconnect:student-auth`, `app_metadata.actor_type = 'student'`, enforced by `requireStudentAuth` middleware).
- **Strict isolation:** Student bearer JWTs are completely separate from CRM `institute_auth` and `platform_auth` JWTs and are non-interchangeable.
- **Session & multi-tenancy:** Global `student_auth` identity can link to active `students` profiles in multiple institutes (`UNIQUE (institute_id, auth_id)`). Institute-scoped endpoints resolve the active profile server-side from `(token.sub, :instituteId)` — the client never passes a `student_id`.
- **Current status:** Student authentication, session lifecycle, institute discovery and context routes are mounted. See [`student-auth-and-context.md`](./api/student-auth-and-context.md). Deployment `CORS_ORIGINS` must include the Student Portal origin for credentialed cookie refresh.

### API notes

- **Base URL:** `NEXT_PUBLIC_API_BASE_URL` (local backend default `http://localhost:4000/v1`).
- **Response envelopes:**
  - Success: `{ data: ... }`
  - Paginated list: `{ data: { <collection>: [...] }, pagination: { total, limit, offset } }`
  - Errors: `{ error: { code, message } }` (branch frontend logic on `error.code`, never on `message` text).
- **Student-facing endpoint inventory:** See [`docs/api/README.md`](./api/README.md) for the complete verified matrix and linked contracts, including institute context/profile/dashboard, academic and finance reads, materials/files, assignments, competitive and practice lifecycles, results, rankings, achievements, performance and notifications.
- **Caching & isolation:** TanStack Query cache keys must include `instituteId` (for institute-scoped queries) so switching institutes or logging out never leaks cached data across tenants or accounts. Never combine `practice` and formal `examinations` query keys or aggregate metrics.
- **Exam privacy gates:** Competitive and practice attempts use server-controlled lifecycles, immutable snapshots and policy-gated score/answer visibility. Active responses omit answer keys; practice and official results remain separate.
- **Known unsupported feature:** Institute announcements have no backend publication model or Student Portal API. Dashboard explicitly marks them unavailable. Other current route limitations are recorded in the API docs.

### Persistence

- **Server/API state:** TanStack Query v5 (in-memory, scoped by `instituteId`, cleared on logout/institute switch).
- **Client UI state:** Zustand for non-sensitive active workspace/institute selection and UI preferences (`theme` via `next-themes` in `localStorage`).
- **Sensitive credentials/auth tokens:** Follow the implemented student auth contract in `docs/api/student-auth-and-context.md`; refresh credentials use the backend HttpOnly cookie and access tokens remain in memory. Do not persist sensitive tokens or PII in `localStorage`.
- **Database:** None in this frontend repo; all persistence lives in `studentconnect-backend` (Supabase Postgres).

### Server Boundaries

All authentication, authorization, tenant isolation, RLS enforcement, request validation, eligibility checks, exam timing/expiry/evaluation, grading, ranking calculation, consent verification, and error normalization live in **`studentconnect-backend`**. The Student Portal performs client-side UX validation (React Hook Form + Zod), runtime response validation at contract boundaries (Zod), presentation, and navigation only.

## Architectural Decisions

Important choices are recorded in `DECISIONS.md`.

Do not silently change this architecture.
