# Changelog

## SUB-QA-06C Shared Isolated Lifecycle Verification — 2027-01-02

**PARTIAL — no authenticated student lifecycle session**

- Paired a temporary Student Portal process with the shared isolated backend; the unauthenticated root returned HTTP 200. A synthetic student record exists in the isolated CRM institute, but no portal credentials/session were established and no academic or restriction state was verified.
- No Student Portal source changed. Evidence and remaining lifecycle blockers are in backend `docs/features/sub-qa-06c-shared-isolated-cross-application-lifecycle-verification.md`.

Newest entry at the top.

This records meaningful completed work, not every code change.

Never edit old entries.

## sub-qa-03 — 2026-12-30

**Feature**

- [`docs/features/sub-qa-03-student-portal-readonly-access.md`](./features/sub-qa-03-student-portal-readonly-access.md)

**Built**

- Consumed backend institute access mode/restriction fields, added shared read-only status, and guarded assignment submission/upload plus competitive and practice attempt start/save/submit flows.
- Kept student reads and communication preference updates available in read-only mode. Server `SUBSCRIPTION_READ_ONLY` responses refresh institute context and retain a distinct error message.
- Verified lint, typecheck, and production build. No backend, CRM, website, or database changes.

**Decisions**

- No architectural decisions.

**Known limitations**

- Full/read-only/restore behavior has not been exercised with live authenticated backend fixtures; this repository defines no frontend test script.

## sub-qa-02 — 2026-12-30

**Feature**

- [`docs/features/sub-qa-02-student-portal-subscription-audit.md`](./features/sub-qa-02-student-portal-subscription-audit.md)

**Built**

- Synchronized student institute discovery/context API documentation with backend SUB-BE-13 and SUB-QA-01B, including `access_mode`, `restriction_reason`, read-only access, precise error distinctions, and the communication-preference exception.
- Audited institute switching/cache isolation, feature gates, module API surfaces, and subscription-sensitive student operations. Recorded the frontend schema/UI/action gaps and the minimal SUB-QA-03 implementation plan. No runtime code changed.

**Decisions**

- No architectural decisions.

**Known gaps**

- Frontend institute Zod schemas currently discard the backend access-mode fields; shared read-only UI and mutation handling remain SUB-QA-03 work.

## com-qa-03 — 2026-12-28

**Feature**

- [`docs/features/com-qa-03-student-portal-communication-e2e.md`](./features/com-qa-03-student-portal-communication-e2e.md)

**Built**

- Completed partial authenticated Student Portal communication verification against the local backend. Notification list/bell, holiday filter/navigation, announcement empty state, and preference save/persistence were checked with live responses.
- Ran 54/54 communication tests, lint, typecheck, and production build successfully. No confirmed frontend defect required a code correction.

**Decisions**

- No architectural decisions.

**Known bugs**

- Fee Reminder category filtering returned no records while a fee reminder row was visible unfiltered; raw request/response evidence is needed to assign ownership.
- Live verification remains partial due to limited fixtures, one authorized student session, and session rate limiting.

## Entry Format

- Use feature slug or area as heading.
- Include enough detail to understand scope.
- Link/reference the feature document.
- Reference decisions.
- Note known bugs or gaps explicitly.

## design-system — 2026-12-20

**Feature**

- `N/A` (Stage 3: Design System — Exact Reference Refinement)

**Built**

- Added semantic tokens `--primary-wash`, `--surface-subtle`, `--purple-soft`, and `--teal-soft` (with dark-mode counterparts) to `app/globals.css` and `docs/DESIGN.md`; updated `--background` (`#F5F6FB`) and `--border` (`#E5E8F1`).
- Tuned `button.tsx` (primary Indigo shadow depth), `card.tsx` (subtle light elevation), `input.tsx` (`h-12`), `badge.tsx` (pill padding), and `progress.tsx` (`h-2.5` indigo-to-violet gradient fill).
- Added reusable `components/common/brand-wave.tsx` for the layered lavender login/home wave.
- Updated `app/page.tsx` to match the crisp white + lavender wave visual style of the reference.
- Rebuilt `app/design-system/page.tsx` to directly mirror frame #10 (exact 4-swatch Color Palette with hex labels, 3-column `Aa` Inter typography panel, side-by-side Primary/Secondary buttons, Completed/Pending/Overdue pills, 72% progress bar) plus a full 10-frame gallery matching every screen in `design/system/student-portal-reference.jpg`.
- Verified `npm run typecheck`, `npm run lint`, `npm run build`, and `next start` smoke checks (`/` → `200`, `/design-system` → `200`).

**Decisions**

- → `DECISIONS.md` `[003]`

**Known bugs**

- None. Live interactive browser verification remains blocked by missing Chrome `DevToolsActivePort`.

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
