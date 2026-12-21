# SP-03 — Application Shell & Navigation

**Status:** Implemented (Frontend SP-03)  
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`)

## Overview

Implements the authenticated, mobile-first Student Portal application shell, responsive navigation, minimal application header, accessible account menu, inline institute switching, theme switching, entitlement gating, and minimal placeholder routes for upcoming modules.

## Route Structure

- **Public / Auth layouts (independent, no portal navigation):**
  - `/` — Public entry page
  - `/login`, `/activate`, `/forgot-password`, `/reset-password` (`app/(auth)/`)
  - `/student/activate`, `/student/reset-password` (alias redirects)
  - `/select-institute` (`app/(portal)/`) — Protected institute picker without shell navigation; honors safe `?next=<path>` redirect (default `/home`)
- **Authenticated application shell (`app/(app)/layout.tsx`):**
  - `/home` — Student Home placeholder
  - `/learn` — Learn placeholder (gated by `academic.enabled`)
  - `/exams` — Exams placeholder (gated by `academic.enabled`)
  - `/progress` — Progress placeholder (gated by `academic.enabled`)
  - `/profile` — Profile placeholder
  - Each page exports `instant = false` (Next.js 16.5.3 `cacheComponents` instant-navigation validation) because `ProtectedRoute` and `StudentAppShell` intentionally avoid rendering/mounting `{children}` until session and institute context are validated.
- **Compatibility redirect:**
  - `/portal` → redirects to `/home`

## Key Implementation Details

- **Responsive shell (`components/layout/student-app-shell.tsx`):**
  - Mobile & tablet (`< lg`): sticky top header (`h-14`) + fixed bottom navigation (`h-14` touch targets) with `viewportFit: "cover"` and `env(safe-area-inset-*)` padding.
  - Desktop (`>= lg`): sticky left sidebar (`w-64`) with institute identity/switcher + vertical primary nav + subtle `StudentConnect` footer, paired with sticky minimal header (`h-16`) and centered `max-w-6xl` content container.
  - Skip-to-content link and semantic `<nav>`, `<aside>`, `<header>`, `<main>` landmarks with `aria-current="page"` active states and visible focus rings.
- **Navigation & entitlements (`config/navigation.ts`, `components/layout/entitlement-gate.tsx`):**
  - Primary sections: Home, Learn, Exams, Progress, Profile.
  - Supports exact and nested route active matching (`pathname === href || pathname.startsWith(`${href}/`)`).
  - Uses existing SP-02 fail-closed `hasEntitlement` check. Sections requiring `academic.enabled` are hidden from navigation and guarded by `EntitlementGate` on direct URL navigation when disabled.
- **Institute context & staleness protection:**
  - Displays active institute name and logo (`InstituteAvatar`) from validated backend context.
  - Re-applies validated institute branding CSS variables when branding payload or Light/Dark mode changes, with luminance-aware contrast for `--primary-soft-foreground`.
  - Shows inline institute switching in both the sidebar switcher and account menu only when multiple eligible memberships exist (`eligibleMemberships.length > 1`).
  - Switching calls `selectInstitute()` (epoch bump, AbortController cancellation, TanStack Query purge, fresh `/context` fetch, branding reset/apply) and keys `<main>` content by `institute.id` to discard stale local component state. If the current route becomes unentitled in the new institute, redirects to `/home`.
  - On direct URL reload without in-memory `activeInstituteId`, attempts to restore the auth-scoped last institute preference via fresh backend validation, falling back to `/select-institute?next=<path>`.
- **Header & Account Menu (`components/layout/app-header.tsx`, `components/layout/account-menu.tsx`):**
  - Built on `@base-ui/react/menu` via `components/ui/dropdown-menu.tsx` (no new dependencies).
  - Reserves a disabled `BellIcon` notifications slot without mock badges or fake notifications.
  - Displays student identity, active institute, inline institute switcher (when eligible), Light / Dark / System theme radio group (`next-themes`), and Logout.
- **Avatar image resilience:**
  - `InstituteAvatar` and `StudentAvatar` track `failedUrl` rather than a sticky boolean so switching institutes cleanly attempts new URLs.
