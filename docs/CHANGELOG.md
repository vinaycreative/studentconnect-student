# Changelog

Newest entry at the top.

This records meaningful completed work, not every code change.

Never edit old entries.

## Entry Format

- Use feature slug or area as heading.
- Include enough detail to understand scope.
- Link/reference the feature document.
- Reference decisions.
- Note known bugs or gaps explicitly.

## Foundation — 2026-12-20

**Feature**

- `N/A` (Stage 2: Project / Code Setup)

**Built**

- Created branch `chore/project-setup`.
- Installed Standard Foundation dependencies compatible with Next.js `16.5.3` / React `19.3.1` / Tailwind CSS v4: `axios`, `@tanstack/react-query`, `zustand`, `zod`, `react-hook-form`, `@hookform/resolvers`, `next-themes`, `lucide-react`, `sonner`, `date-fns`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`, `@base-ui/react`, and dev dependency `shadcn@4.24.1`.
- Added `typecheck` script (`tsc --noEmit`) to `package.json`.
- Created documented root-level architecture folders (`features/`, `config/`, `hooks/`, `store/`, `types/`, `design/system/`, `design/screens/`, `components/ui/`, `components/common/`, `components/providers/`).
- Configured `components.json` (`base-nova` preset, neutral CSS variables), `.env.example`, `config/site.ts`, `types/api.ts`, `lib/env.ts`, `lib/utils.ts`, `lib/query-client.ts`, and `lib/http.ts` (Axios client with `{ error: { code, message } }` normalization, pluggable student auth refresh hook, and institute-scoped stale-request guards).
- Configured neutral Tailwind v4 semantic tokens + `@custom-variant dark` in `app/globals.css`, `ThemeProvider`, `QueryProvider`, `Toaster`, `AppProviders`, `app/layout.tsx`, and minimal `app/page.tsx` with `ThemeModeSwitcher`.
- Verified `npm run typecheck`, `npm run lint`, `npm run build`, and `next start` smoke checks (`/` → `200`, `/does-not-exist` → `404`).

**Decisions**

- → `DECISIONS.md` `[001]`, `[002]`, `[003]`, `[004]`

**Known bugs**

- None. Interactive browser click check for Light/Dark/System theme toggle deferred to Stage 3 (`/design-system`).

## Foundation — [YYYY-MM-DD]

**Feature**

- `docs/features/[feature-slug].md` or `N/A`

**Built**

- [Foundation work completed.]

**Decisions**

- [None / → DECISIONS.md [NNN]]

**Known bugs**

- [None / known issues.]

## [feature-slug] — [YYYY-MM-DD]

**Feature**

- `docs/features/[feature-slug].md`

**Built**

- [What was implemented.]

**Decisions**

- [None / → DECISIONS.md [NNN]]

**Known bugs**

- [None / known issues.]
