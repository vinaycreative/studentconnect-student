# Design System

> Derived from the supplied StudentConnect — Student Portal reference sheet at [`design/system/student-portal-reference.jpg`](../design/system/student-portal-reference.jpg).
> Never invent unrelated visual styles or hardcode hex colors inside feature UI components. Always use semantic Tailwind classes backed by CSS variables in `app/globals.css`.

## Design Mode

- **Mode:** Custom (reference-driven)
- **Theme:** Light / Dark / System via `next-themes` (default `system`)
- **Primary Brand Support:** Institute-specific branding overrides `--primary` / `--primary-foreground` / `--brand-accent` tokens dynamically once the backend branding API exists; default StudentConnect Indigo is used until overridden.
- **Font:** `Inter` (primary sans), `Geist Mono` (codes, timers, tabular monospace)
- **Icons:** `lucide-react`
- **Component Library:** `shadcn/ui` (`base-nova` / `@base-ui/react`)

---

## 1. Semantic Color System (CSS Variables)

All colors are declared in `app/globals.css` with paired Light and Dark values. Feature components must reference semantic utilities (`bg-primary`, `bg-success-soft text-success-foreground`, etc.) rather than raw hex codes.

### Core Brand & Neutrals

| Role | Tailwind Class | Light Mode | Dark Mode | Usage |
| --- | --- | --- | --- | --- |
| Background | `bg-background` | `#F8F9FC` | `#0B0F19` | Main app canvas |
| Foreground | `text-foreground` | `#0F172A` | `#F8FAFC` | Primary text |
| Card | `bg-card text-card-foreground` | `#FFFFFF` | `#121826` | Cards, panels, sheets |
| Popover | `bg-popover text-popover-foreground` | `#FFFFFF` | `#121826` | Menus, dropdowns, toasts |
| Primary | `bg-primary text-primary-foreground` | `#4F46E5` | `#6366F1` | Primary CTAs, active tabs/nav, progress fills, timers |
| Primary Soft | `bg-primary-soft text-primary-soft-foreground` | `#EEF0FF` / `#3730A3` | `rgba(99,102,241,0.16)` / `#C7D2FE` | Next Lecture hero card, active schedule slot, selected MCQ option |
| Primary Wash | `bg-primary-wash` | `#E2DDFF` | `rgba(124,58,237,0.24)` | Lavender gradient wave and hero card blend |
| Surface Subtle | `bg-surface-subtle` | `#F5F6FA` | `#182032` | Inactive day pills, secondary schedule rows, MCQ idle options |
| Purple Soft | `bg-purple-soft text-purple-soft-foreground` | `#F2EBFF` / `#7C3AED` | `rgba(139,92,246,0.16)` / `#C4B5FD` | Assignments icon/metric tile |
| Teal Soft | `bg-teal-soft text-teal-soft-foreground` | `#E0F7F4` / `#0D9488` | `rgba(20,184,166,0.16)` / `#5EEAD4` | Secondary subject icon tile |
| Secondary | `bg-secondary text-secondary-foreground` | `#F1F5F9` / `#0F172A` | `#1E293B` / `#F1F5F9` | Subtle tracks, secondary fills |
| Muted | `bg-muted text-muted-foreground` | `#F1F5F9` / `#64748B` | `#1E293B` / `#94A3B8` | Supporting labels, metadata, inactive states |
| Accent | `bg-accent text-accent-foreground` | `#EEF2FF` / `#3730A3` | `#1E293B` / `#E2E8F0` | Hover states, soft interactive highlights |
| Destructive | `bg-destructive text-destructive-foreground` | `#DC2626` / `#FFFFFF` | `#EF4444` / `#FFFFFF` | Destructive actions, critical errors |
| Border | `border-border` | `#E2E8F0` | `#243044` | Hairline dividers, card/input borders |
| Input | `border-input` | `#E2E8F0` | `#2A364B` | Form input borders |
| Ring | `ring-ring` | `#4F46E5` | `#6366F1` | Focus rings |

### Semantic Status Colors

Explicitly sourced from the reference sheet (`Success #16A34A`, `Warning #D97706`, `Error #DC2626`) plus soft tinted badge/card surfaces for readable contrast in both modes.

| Role | Solid Token | Soft Surface Token | Light Solid / Soft BG / Text | Dark Solid / Soft BG / Text | Usage |
| --- | --- | --- | --- | --- | --- |
| Success | `bg-success text-success-foreground` | `bg-success-soft text-success-soft-foreground` | `#16A34A` / `#DCFCE7` / `#15803D` | `#22C55E` / `rgba(34,197,94,0.16)` / `#86EFAC` | Attendance %, Passed, Completed, Submitted, Evaluated |
| Warning | `bg-warning text-warning-foreground` | `bg-warning-soft text-warning-soft-foreground` | `#D97706` / `#FEF3C7` / `#B45309` | `#F59E0B` / `rgba(245,158,11,0.16)` / `#FCD34D` | Pending, Featured, trophy/reward highlights, dues attention |
| Error | `bg-error text-error-foreground` | `bg-error-soft text-error-soft-foreground` | `#DC2626` / `#FEE2E2` / `#B91C1C` | `#EF4444` / `rgba(239,68,68,0.16)` / `#FCA5A5` | Overdue, Due amounts, failed/missing states |
| Info | `bg-info text-info-foreground` | `bg-info-soft text-info-soft-foreground` | `#2563EB` / `#DBEAFE` / `#1D4ED8` | `#3B82F6` / `rgba(59,130,246,0.16)` / `#93C5FD` | Informational chips, lecture/course icon tiles |

### Subject & Metric Soft Accent Tiles

Soft pastel icon/metric tiles observed in the reference dashboard, schedule, and progress screens:
- **Indigo/Violet:** `bg-primary-soft text-primary` (Next Lecture, selected items, brand)
- **Purple:** `bg-violet-500/12 text-violet-700 dark:text-violet-300` (Assignments)
- **Blue:** `bg-info-soft text-info-soft-foreground` (Courses, Attendance card)
- **Green:** `bg-success-soft text-success-soft-foreground` (Attendance, Avg. Score)
- **Amber:** `bg-warning-soft text-warning-soft-foreground` (Fees, Achievements, Awards)
- **Teal:** `bg-teal-500/12 text-teal-700 dark:text-teal-300` (Secondary subject differentiation)
- **Rose/Red:** `bg-error-soft text-error-soft-foreground` (Upcoming exams / Overdue / Due)

---

## 2. Typography

**Font Family (Sans):** `Inter`, `ui-sans-serif`, `system-ui`, `sans-serif` (loaded via `next/font/google` in `app/layout.tsx` as `--font-inter`).
**Font Family (Mono):** `Geist Mono`, `ui-monospace`, `monospace` (`--font-geist-mono`).

Use `tabular-nums` on all scores, marks, percentages, ranks, fee amounts, countdown timers, and dates in tables/cards.

### Scale

| Role | Size | Line Height | Weight | Tracking | Tailwind |
| --- | --- | --- | --- | --- | --- |
| **Display / Hero Score** | 28–32px | 1.15 | 700 | -0.02em | `text-3xl font-bold tracking-tight tabular-nums` |
| **Heading** | 24px | 1.25 | 600 | -0.02em | `text-2xl font-semibold tracking-tight` |
| **Title** | 18px | 1.35 | 600 | -0.01em | `text-lg font-semibold tracking-tight` |
| **Card Title** | 16px | 1.4 | 600 | -0.01em | `text-base font-semibold` |
| **Body** | 14px | 1.5 | 400 | normal | `text-sm font-normal` |
| **Label / Control** | 14px | 1.4 | 500 | normal | `text-sm font-medium` |
| **Caption / Badge** | 12px | 1.35 | 500–600 | normal | `text-xs font-medium` / `font-semibold` |
| **Micro (Bottom Nav)** | 11px | 1.2 | 500 | normal | `text-[11px] font-medium` |

---

## 3. Spacing & Border Radius

Use Tailwind's standard spacing scale.

| Token | Value | Tailwind Class | Usage |
| --- | --- | --- | --- |
| **micro** | 4px | `gap-1` / `p-1` | Badge icon gap, compact stacks |
| **base** | 8px | `gap-2` / `p-2` | Icon-to-label, tight groups |
| **sm** | 12px | `gap-3` / `p-3` | List rows, compact cards, grid gaps |
| **standard** | 16px | `gap-4` / `p-4` | Card padding, page horizontal padding (mobile) |
| **section** | 24px | `gap-6` / `p-6` | Section rhythm, tablet/desktop card padding |
| **macro** | 32px | `gap-8` / `p-8` | Major vertical sections |

### Component Defaults

| Element | Radius | Tailwind Class |
| --- | --- | --- |
| Progress bars, status badges, chips, avatars | 9999px | `rounded-full` |
| Inputs, buttons, icon tiles | 12px | `rounded-xl` |
| Cards, schedule blocks, dialogs, sheets | 16px | `rounded-2xl` |
| Small tooltips, nested pills | 8px | `rounded-lg` |

---

## 4. Layout & Navigation (Mobile-First)

### Mobile Shell (`< 768px`)

```text
┌─────────────────────────────┐
│ Sticky Top Bar (56px)       │
├─────────────────────────────┤
│ Scrollable Content          │
│ px-4 py-4 pb-24             │
├─────────────────────────────┤
│ Bottom Navigation (5 tabs)  │
│ Home | Learn | Exams |      │
│ Progress | Profile          │
└─────────────────────────────┘
```

### Desktop / Tablet Shell (`≥ 768px` / `≥ 1024px`)

- Expand gracefully into a centered container (`max-w-5xl` or `max-w-6xl mx-auto px-6 lg:px-8`) with a left navigation rail/sidebar (`lg:flex`) replacing the mobile bottom navigation.
- Preserve single visual edge alignment between header and main content.
- Never cram a 375px phone frame onto desktop or squeeze desktop tables onto mobile.

### Mobile Transformations

- **Bottom Nav (mobile)** → Sidebar / Top Nav (desktop)
- **2×2 KPI summary cards** → 4-column grid on desktop
- **Horizontal day picker & card list** → Split schedule / calendar view on tablet/desktop
- **Single-column MCQ exam runner** → Question canvas + question palette sidebar on desktop
- **Tabs** → Underline style with `border-primary` active indicator; keep scrollable on narrow screens

**Minimum comfortable touch target:** `44px` (`min-h-11` for primary CTAs, inputs, list items, and nav tabs).

---

## 5. Brand Mark

- Rounded-square badge (`rounded-2xl`) with Indigo-to-Violet gradient (`bg-gradient-to-br from-primary to-violet-600`) and crisp white `GraduationCap` Lucide icon.
- Wordmark: `StudentConnect` (`font-bold tracking-tight`) + subtitle `Student Portal` (`text-xs text-muted-foreground`).
- When institute-specific branding is returned by the backend in future features, display the active institute logo/name alongside the portal identity.

---

## 6. Components

### Buttons (`components/ui/button.tsx`)

- **Primary:** Solid `bg-primary text-primary-foreground hover:bg-primary/90`
- **Secondary:** Outlined `border border-input bg-card text-primary hover:bg-primary-soft` (matches reference secondary button style)
- **Soft / Tonal:** `bg-secondary text-secondary-foreground hover:bg-secondary/80`
- **Ghost:** `hover:bg-muted text-foreground`
- **Destructive:** `bg-destructive text-destructive-foreground hover:bg-destructive/90`
- **Sizes:** `sm` (`h-9`), `default` (`h-11`, mobile-friendly `44px` default), `lg` (`h-12`), `icon` (`size-11`).

### Inputs (`components/ui/input.tsx`)

- Height `h-11` (`44px`), `rounded-xl`, `bg-card` / `border-input`.
- Support leading icon slot and trailing action slot (e.g., password visibility toggle).
- Must clearly style: **Default**, **Focus** (`focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:border-primary`), **Disabled** (`opacity-50 cursor-not-allowed`), **Error** (`aria-invalid:border-destructive aria-invalid:ring-destructive/20`).

### Cards (`components/ui/card.tsx`)

- Default: `rounded-2xl border border-border bg-card text-card-foreground` + light-mode soft shadow (`shadow-xs dark:shadow-none`).
- Hero / Highlight card: soft indigo tint gradient surface (`bg-gradient-to-br from-primary-soft to-violet-500/8 border-primary/15`).
- KPI Summary tiles: soft pastel icon tile + label + `tabular-nums` metric value.

### Badges / Status Pills (`components/ui/badge.tsx`)

- `rounded-full px-2.5 py-1 text-xs font-semibold`
- Variants: `default` (primary soft), `success` (Completed, Submitted, Evaluated, Passed), `warning` (Pending, Featured), `error` (Overdue, Due), `info` (Upcoming, Informational), `secondary` (Neutral).

### Progress (`components/ui/progress.tsx`)

- Track: `h-2 w-full overflow-hidden rounded-full bg-secondary`
- Indicator: `h-full rounded-full bg-primary transition-all duration-300 ease-out` (plus `success` / `warning` / `error` variants if needed).

---

## 7. Motion & Elevation

Keep motion subtle, crisp, and respect `prefers-reduced-motion`.

- **Micro:** `duration-150 ease-in-out` (buttons, tabs, MCQ option selection)
- **Macro:** `duration-200 ease-out` (sheets, modals, view transitions)

### Shadows (Light Mode Only)

In Dark mode, rely on `border-border` and subtle surface luminance steps rather than drop shadows.

- **Low:** `shadow-xs` (cards, inputs)
- **Medium:** `shadow-sm` (floating headers, active nav)
- **High:** `shadow-lg` (dialogs, sheets, popovers)

---

## 8. Data States (Loading / Empty / Error)

Every data-driven screen MUST handle:

- **Loading** → Shimmering neutral skeletons matching card/row geometry (or inline spinner on action buttons).
- **Empty** → Soft icon tile + concise explanation + clear primary action where applicable.
- **Error** → Friendly message (mapped from `error.code`, never raw stack traces) + Retry action.

---

## 9. Formal vs. Practice Visual Distinction

Per `DECISIONS.md` `[003]`, visually distinguish **Formal Examinations / Official Results** from **Practice Tests / Practice Progress**:
- Always show explicit context labels/badges (e.g., `Official Exam` vs. `Practice Test`) and never place formal grades and practice accuracy inside the same KPI number or trend chart.

---

## 10. AI Implementation Rule

Before implementing any UI:

1. Read `docs/DESIGN.md` and check `design/system/student-portal-reference.jpg`.
2. Reuse `components/ui/` and `components/common/` primitives.
3. Use semantic CSS-variable tokens only — zero raw hex colors in feature components.
4. Design mobile-first with `44px` touch targets and clean desktop expansion.
5. Verify Light, Dark, and System themes.
