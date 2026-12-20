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

> If any required section remains placeholder text, stop before dependent New Feature/foundation work. Do not invent base URLs, authentication, or external services.

### API pattern

[Next.js API Routes / Separate Node.js + Express backend at [URL]]

### Feature folders

[List actual feature folders and responsibilities.]

### External services

[List services and purpose. Write `None` if none.]

### Authentication

[Authentication strategy.]

### API notes

[Base URL, authentication method, endpoint groups, caching/pagination. Write `None` if no external API.]

### Persistence

[What is persisted, mechanism, and why. Write `None` if nothing persists.]

### Server Boundaries

[Where authentication/authorization, request validation, business logic, data access, and error normalization live.]

## Architectural Decisions

Important choices are recorded in `DECISIONS.md`.

Do not silently change this architecture.
