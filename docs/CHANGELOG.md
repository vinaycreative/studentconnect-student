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

## design-system — 2026-12-20

**Feature**

- `N/A` (Stage 3: Design System)

**Built**

- Archived uploaded visual reference at `design/system/student-portal-reference.jpg`.
- Updated `docs/DESIGN.md` with reference-driven semantic palette (`#4F46E5` Indigo primary, `#16A34A` Success, `#D97706` Warning, `#DC2626` Error, soft tinted surfaces, tuned dark mode), `Inter` + `Geist Mono` typography scale, radii, spacing, mobile-first 5-tab layout rules, component defaults, and Formal vs. Practice badge distinction.
- Switched root font in `app/layout.tsx` to `Inter` (`next/font/google`) and updated `app/globals.css` with paired Light/Dark semantic tokens.
- Added `components/common/brand-logo.tsx` and generated + tuned 6 `shadcn/ui` (`base-nova`) primitives under `components/ui/`: `button.tsx` (`44px` default touch target, outlined `secondary`, `soft`), `badge.tsx` (`success`, `warning`, `error`, `info`, `solid`), `input.tsx` (`h-11`, `rounded-xl`), `card.tsx` (`rounded-2xl`), `progress.tsx` (`h-2`, `rounded-full`), and `label.tsx` — all importing `@/lib/utils`.
- Updated minimal root preview (`app/page.tsx`) with `BrandLogo`, `ThemeModeSwitcher`, and link to `/design-system`.
- Built `/design-system` (`app/design-system/page.tsx`) showcasing brand identity, semantic colors, typography, buttons, inputs, status badges, progress indicators, card/MCQ specimens, spacing, radii, data states, and mobile bottom navigation specimen.
- Verified `npm run typecheck`, `npm run lint`, `npm run build`, and `next start` smoke checks (`/` → `200`, `/design-system` → `200`, `/does-not-exist` → `404`, CSS tokens present).

**Decisions**

- → `DECISIONS.md` `[003]` (Formal vs. Practice visual distinction)

**Known bugs**

- None. Interactive browser click check for Light/Dark/System was blocked because Chrome remote debugging (`DevToolsActivePort`) was unavailable in this environment.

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
