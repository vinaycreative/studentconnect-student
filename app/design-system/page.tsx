import type { Metadata } from "next"
import Link from "next/link"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  AwardIcon,
  BarChart3Icon,
  BellIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  CalendarIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  ClockIcon,
  CoinsIcon,
  EyeIcon,
  FileTextIcon,
  FlaskConicalIcon,
  HomeIcon,
  InboxIcon,
  LockIcon,
  MedalIcon,
  RefreshCwIcon,
  SearchIcon,
  SigmaIcon,
  StarIcon,
  TrophyIcon,
  UserIcon,
} from "lucide-react"

import { BrandLogo } from "@/components/common/brand-logo"
import { BrandWave } from "@/components/common/brand-wave"
import { ThemeModeSwitcher } from "@/components/common/theme-mode-switcher"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Design System — StudentConnect Student Portal",
  description:
    "Exact visual design system and 10-screen mobile-first reference showcase for StudentConnect Student Portal.",
}

const CORE_SWATCHES = [
  { name: "Primary", hex: "#4F46E5", cls: "bg-primary" },
  { name: "Success", hex: "#16A34A", cls: "bg-success" },
  { name: "Warning", hex: "#D97706", cls: "bg-warning" },
  { name: "Error", hex: "#DC2626", cls: "bg-error" },
] as const

const SOFT_SWATCHES = [
  { name: "Primary Soft", cls: "bg-primary-soft border border-primary/15" },
  { name: "Primary Wash", cls: "bg-primary-wash border border-primary/15" },
  { name: "Success Soft", cls: "bg-success-soft" },
  { name: "Warning Soft", cls: "bg-warning-soft" },
  { name: "Error Soft", cls: "bg-error-soft" },
  { name: "Info Soft", cls: "bg-info-soft" },
  { name: "Purple Soft", cls: "bg-purple-soft" },
  { name: "Teal Soft", cls: "bg-teal-soft" },
] as const

const NAV_ITEMS = [
  { key: "home", label: "Home", icon: HomeIcon },
  { key: "learn", label: "Learn", icon: BookOpenIcon },
  { key: "exams", label: "Exams", icon: FileTextIcon },
  { key: "progress", label: "Progress", icon: BarChart3Icon },
  { key: "profile", label: "Profile", icon: UserIcon },
] as const

function PhoneFrame({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          "relative flex min-h-[540px] flex-col overflow-hidden rounded-[28px] border border-border bg-card shadow-[0_8px_28px_rgba(15,23,42,0.06)] dark:shadow-none",
          className
        )}
      >
        {children}
      </div>
      <p className="text-center text-xs font-medium text-muted-foreground">
        {label}
      </p>
    </div>
  )
}

function PhoneBottomNav({
  active,
}: {
  active: (typeof NAV_ITEMS)[number]["key"]
}) {
  return (
    <div className="mt-auto border-t border-border bg-card px-2 py-2">
      <div className="grid grid-cols-5 gap-1">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const isActive = key === active
          return (
            <div
              key={key}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-0.5 text-[10px] font-medium",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-lg",
                  isActive && "bg-primary text-primary-foreground"
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              <span>{label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PerformanceTrendChart() {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold text-foreground">Performance Trend</p>
      <div className="rounded-xl border border-border bg-card p-2.5">
        <svg viewBox="0 0 260 120" className="h-28 w-full" aria-label="Performance trend line chart">
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-accent)" stopOpacity="0.24" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4, 5].map((row) => {
            const y = 12 + row * 17
            return (
              <g key={row}>
                <line
                  x1="30"
                  y1={y}
                  x2="250"
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <text
                  x="25"
                  y={y + 3}
                  textAnchor="end"
                  fontSize="8"
                  fill="var(--muted-foreground)"
                >
                  {100 - row * 20}%
                </text>
              </g>
            )
          })}
          <path
            d="M42,52 L106,40 L170,31 L234,20 L234,97 L42,97 Z"
            fill="url(#trendFill)"
          />
          <polyline
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points="42,52 106,40 170,31 234,20"
          />
          {[
            [42, 52, "Unit 1"],
            [106, 40, "Unit 2"],
            [170, 31, "Unit 3"],
            [234, 20, "Unit 4"],
          ].map(([x, y, label]) => (
            <g key={label as string}>
              <circle
                cx={x as number}
                cy={y as number}
                r="3.5"
                fill="var(--brand-accent)"
                stroke="var(--card)"
                strokeWidth="1.5"
              />
              <text
                x={x as number}
                y="112"
                textAnchor="middle"
                fontSize="8.5"
                fill="var(--muted-foreground)"
              >
                {label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}

export default function DesignSystemPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
              aria-label="Back to home"
            >
              <ArrowLeftIcon className="size-4" />
            </Link>
            <BrandLogo size="sm" />
          </div>
          <ThemeModeSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-8 md:px-6">
        {/* Hero Header */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <Badge variant="default">Exact Reference Match · Stage 3</Badge>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              StudentConnect Design System
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Tokens, typography, components, and all 10 mobile-first screens
              recreated from the approved Student Portal reference sheet with
              full Light, Dark, and System theme support.
            </p>
          </div>
        </section>

        {/* Core Design System Spec Card (mirrors Frame #10 directly) */}
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <Card className="p-6">
            <CardContent className="space-y-6 p-0">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                  Design System
                </h2>
              </div>

              {/* Color Palette */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-foreground">
                  Color Palette
                </h3>
                <div className="grid grid-cols-4 gap-3">
                  {CORE_SWATCHES.map((s) => (
                    <div key={s.name} className="space-y-2 text-center">
                      <div className={cn("aspect-[5/4] w-full rounded-xl", s.cls)} />
                      <div className="leading-tight">
                        <p className="text-xs font-semibold text-foreground">
                          {s.name}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {s.hex}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-2 pt-1 sm:grid-cols-8">
                  {SOFT_SWATCHES.map((s) => (
                    <div key={s.name} className="space-y-1 text-center">
                      <div className={cn("h-7 w-full rounded-lg", s.cls)} />
                      <p className="text-[10px] leading-tight text-muted-foreground">
                        {s.name.replace(" Soft", "")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Typography */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-foreground">
                  Typography (Inter)
                </h3>
                <div className="grid grid-cols-3 gap-3 rounded-2xl bg-surface-subtle p-4 text-center">
                  <div className="space-y-1">
                    <p className="text-2xl font-semibold tracking-tight text-foreground">
                      Aa
                    </p>
                    <p className="text-xs font-semibold text-foreground">
                      Heading
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      24 / 600
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-lg font-semibold tracking-tight text-foreground">
                      Aa
                    </p>
                    <p className="text-xs font-semibold text-foreground">Title</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      18 / 600
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-normal text-foreground">Aa</p>
                    <p className="text-xs font-semibold text-foreground">Body</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      14 / 400
                    </p>
                  </div>
                </div>
              </div>

              {/* Components */}
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  Components
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="default" className="w-full">
                    Primary
                  </Button>
                  <Button variant="secondary" className="w-full">
                    Secondary
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success">Completed</Badge>
                  <Badge variant="warning">Pending</Badge>
                  <Badge variant="error">Overdue</Badge>
                  <Badge variant="info">Practice Test</Badge>
                  <Badge variant="solid">Official Exam</Badge>
                </div>
                <div className="flex items-center gap-3">
                  <Progress value={72} className="flex-1" />
                  <span className="text-xs font-semibold tabular-nums text-foreground">
                    72%
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Interactive States & Form Controls */}
          <Card className="p-6">
            <CardContent className="space-y-6 p-0">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Form Controls &amp; States
                </h2>
                <p className="text-xs text-muted-foreground">
                  48px rounded-xl inputs, icon slots, focus ring, validation, and
                  loading/empty/error states.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ds-id">Student ID</Label>
                  <div className="relative">
                    <UserIcon
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input id="ds-id" placeholder="Student ID" className="pl-10" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-pw">Password</Label>
                  <div className="relative">
                    <LockIcon
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="ds-pw"
                      type="password"
                      placeholder="Password"
                      className="pr-10 pl-10"
                    />
                    <EyeIcon
                      className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-err">Error State</Label>
                  <Input id="ds-err" defaultValue="bad-id" aria-invalid="true" />
                  <p className="text-xs font-medium text-error-soft-foreground">
                    Invalid student credentials.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-dis">Disabled State</Label>
                  <Input id="ds-dis" value="Read-only field" disabled />
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <p className="text-xs font-semibold text-foreground">
                  Button Variants &amp; Sizes
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm">Small</Button>
                  <Button size="default">Default</Button>
                  <Button size="lg">Large</Button>
                  <Button variant="soft">Soft</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="destructive">Destructive</Button>
                </div>
              </div>

              <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-surface-subtle p-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Loading
                  </p>
                  <div className="space-y-2 animate-pulse">
                    <div className="h-3 w-3/4 rounded bg-secondary" />
                    <div className="h-2.5 w-full rounded bg-secondary" />
                    <div className="h-2.5 w-2/3 rounded bg-secondary" />
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface-subtle p-3 text-center">
                  <InboxIcon className="size-4 text-primary" />
                  <p className="text-xs font-semibold text-foreground">Empty</p>
                  <p className="text-[11px] text-muted-foreground">No records</p>
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface-subtle p-3 text-center">
                  <AlertCircleIcon className="size-4 text-error" />
                  <p className="text-xs font-semibold text-foreground">Error</p>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary"
                  >
                    <RefreshCwIcon className="size-3" />
                    Retry
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Full 9-Screen Reference Gallery */}
        <section className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Reference Screen Specimens (1–9)
            </h2>
            <p className="text-sm text-muted-foreground">
              Visual preview of all 9 mobile-first screens from your attachment
              using live design tokens and static sample data (not wired to
              APIs).
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {/* Screen 1: Login */}
            <PhoneFrame label="1 · Login">
              <div className="flex flex-1 flex-col justify-center gap-4 px-5 py-8">
                <BrandLogo size="md" layout="stacked" />
                <div className="pt-1 text-center">
                  <p className="text-xl font-semibold tracking-tight text-foreground">
                    Welcome Back
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Sign in to your student account
                  </p>
                </div>
                <div className="space-y-2.5">
                  <div className="relative">
                    <UserIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <div className="flex h-10 items-center rounded-xl border border-input bg-card pl-9 text-xs text-muted-foreground">
                      Student ID
                    </div>
                  </div>
                  <div className="relative">
                    <LockIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <div className="flex h-10 items-center rounded-xl border border-input bg-card pr-9 pl-9 text-xs text-muted-foreground">
                      Password
                    </div>
                    <EyeIcon className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                  <Button className="h-10 w-full">Sign In</Button>
                  <p className="pt-1 text-center text-[11px] font-semibold text-primary">
                    Forgot your password?
                  </p>
                </div>
              </div>
              <BrandWave className="h-20 w-full shrink-0" />
            </PhoneFrame>

            {/* Screen 2: Dashboard */}
            <PhoneFrame label="2 · Dashboard">
              <div className="flex-1 space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-full bg-info-soft text-xs font-bold text-info-soft-foreground">
                      A
                    </div>
                    <div>
                      <p className="text-sm font-semibold leading-tight text-foreground">
                        Good morning, Aarav
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Keep up the great learning!
                      </p>
                    </div>
                  </div>
                  <div className="relative">
                    <BellIcon className="size-4 text-foreground" />
                    <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-error" />
                  </div>
                </div>

                {/* Next Lecture Hero Card */}
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-primary/15 bg-linear-to-r from-primary-soft via-primary-wash/70 to-purple-soft p-3.5">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 rounded-md bg-card/85 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                      <CalendarIcon className="size-3 text-primary" />
                      Next Lecture
                    </span>
                    <p className="text-xs font-bold text-foreground">
                      Physics – Laws of Motion
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Today, 10:30 AM · Batch A
                    </p>
                  </div>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <ChevronRightIcon className="size-3.5" />
                  </span>
                </div>

                {/* 2x2 KPI Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-border bg-card p-2.5">
                    <div className="mb-1.5 flex size-7 items-center justify-center rounded-lg bg-success-soft text-success-soft-foreground">
                      <CalendarCheckIcon className="size-3.5" />
                    </div>
                    <p className="text-[11px] font-semibold text-foreground">
                      Attendance
                    </p>
                    <p className="text-sm font-bold tabular-nums text-success">
                      92%
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-2.5">
                    <div className="mb-1.5 flex size-7 items-center justify-center rounded-lg bg-purple-soft text-purple-soft-foreground">
                      <ClipboardListIcon className="size-3.5" />
                    </div>
                    <p className="text-[11px] font-semibold text-foreground">
                      Assignments
                    </p>
                    <p className="text-xs font-bold text-error">3 Pending</p>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-2.5">
                    <div className="mb-1.5 flex size-7 items-center justify-center rounded-lg bg-error-soft text-error-soft-foreground">
                      <FileTextIcon className="size-3.5" />
                    </div>
                    <p className="text-[11px] font-semibold text-foreground">
                      Examinations
                    </p>
                    <p className="text-xs font-bold text-error">1 Upcoming</p>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-2.5">
                    <div className="mb-1.5 flex size-7 items-center justify-center rounded-lg bg-warning-soft text-warning-soft-foreground">
                      <CoinsIcon className="size-3.5" />
                    </div>
                    <p className="text-[11px] font-semibold text-foreground">
                      Fees
                    </p>
                    <p className="text-xs font-bold tabular-nums text-error">
                      ₹12,500 Due
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-foreground">
                      Upcoming Tasks
                    </p>
                    <span className="text-[10px] font-semibold text-primary">
                      View All
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-surface-subtle px-3 py-2 text-[11px] font-medium text-foreground">
                    Weekly Physics Test
                  </div>
                </div>
              </div>
              <PhoneBottomNav active="home" />
            </PhoneFrame>

            {/* Screen 3: My Courses */}
            <PhoneFrame label="3 · My Courses">
              <div className="flex-1 space-y-4 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-lg font-bold tracking-tight text-foreground">
                    My Courses
                  </p>
                  <SearchIcon className="size-4 text-foreground" />
                </div>

                <div className="flex gap-5 border-b border-border text-xs font-semibold">
                  <span className="border-b-2 border-primary pb-2 text-primary">
                    Active (2)
                  </span>
                  <span className="pb-2 text-muted-foreground">Completed</span>
                </div>

                <div className="space-y-3">
                  <div className="space-y-3 rounded-2xl border border-border bg-card p-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info-soft-foreground">
                        <FlaskConicalIcon className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-foreground">
                          JEE Preparation
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Batch: JEE A
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Progress 72%</span>
                        <ArrowRightIcon className="size-3.5 text-muted-foreground" />
                      </div>
                      <Progress value={72} />
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-border bg-card p-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success-soft-foreground">
                        <SigmaIcon className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-foreground">
                          Advanced Mathematics
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Batch: Math A
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Progress 58%</span>
                        <ArrowRightIcon className="size-3.5 text-muted-foreground" />
                      </div>
                      <Progress value={58} />
                    </div>
                  </div>
                </div>
              </div>
              <PhoneBottomNav active="learn" />
            </PhoneFrame>

            {/* Screen 4: Lecture Schedule */}
            <PhoneFrame label="4 · Lecture Schedule">
              <div className="flex-1 space-y-4 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-lg font-bold tracking-tight text-foreground">
                    Lecture Schedule
                  </p>
                  <CalendarIcon className="size-4 text-foreground" />
                </div>

                <div className="grid grid-cols-5 gap-1.5 text-center">
                  {[
                    ["Mon", "21", true],
                    ["Tue", "22", false],
                    ["Wed", "23", false],
                    ["Thu", "24", false],
                    ["Fri", "25", false],
                  ].map(([day, date, active]) => (
                    <div
                      key={day as string}
                      className={cn(
                        "rounded-xl py-2",
                        active
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-surface-subtle text-foreground"
                      )}
                    >
                      <p className="text-[10px] opacity-80">{day}</p>
                      <p className="text-xs font-bold tabular-nums">{date}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 rounded-2xl border border-primary/15 bg-primary-soft p-3">
                    <span className="w-12 shrink-0 text-[10px] font-semibold tabular-nums text-foreground">
                      10:30 AM
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground">Physics</p>
                      <p className="text-[10px] text-muted-foreground">
                        Laws of Motion · Room 101
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface-subtle p-3">
                    <span className="w-12 shrink-0 text-[10px] font-semibold tabular-nums text-foreground">
                      12:00 PM
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-info-soft text-info-soft-foreground">
                        <FlaskConicalIcon className="size-3.5" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          Chemistry
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Chemical Bonding · Room 102
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface-subtle p-3">
                    <span className="w-12 shrink-0 text-[10px] font-semibold tabular-nums text-foreground">
                      02:30 PM
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-teal-soft text-teal-soft-foreground">
                        <SigmaIcon className="size-3.5" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          Mathematics
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Differentiation · Room 103
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <PhoneBottomNav active="learn" />
            </PhoneFrame>

            {/* Screen 5: Assignments */}
            <PhoneFrame label="5 · Assignments">
              <div className="flex-1 space-y-4 p-4">
                <div className="flex items-center gap-2">
                  <ArrowLeftIcon className="size-4 text-foreground" />
                  <p className="text-lg font-bold tracking-tight text-foreground">
                    Assignments
                  </p>
                </div>

                <div className="flex gap-4 border-b border-border text-xs font-semibold">
                  <span className="border-b-2 border-primary pb-2 text-primary">
                    All
                  </span>
                  <span className="pb-2 text-muted-foreground">Pending (3)</span>
                  <span className="pb-2 text-muted-foreground">Submitted</span>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <FileTextIcon className="size-4" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold text-foreground">
                          Physics – Worksheet 04
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Due: Mar 22, 2025
                        </p>
                      </div>
                    </div>
                    <Badge variant="error" className="px-2 py-0.5 text-[10px]">
                      Pending
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-info-soft text-info-soft-foreground">
                        <FileTextIcon className="size-4" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold text-foreground">
                          Chemistry – Lab Report
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Due: Mar 20, 2025
                        </p>
                      </div>
                    </div>
                    <Badge variant="success" className="px-2 py-0.5 text-[10px]">
                      Submitted
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-purple-soft text-purple-soft-foreground">
                        <FileTextIcon className="size-4" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold text-foreground">
                          Math – Exercise 07
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Due: Mar 18, 2025
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="success"
                      className="flex-col px-2 py-1 text-[9px] leading-tight"
                    >
                      <span>Evaluated</span>
                      <span className="tabular-nums font-bold">18 / 20</span>
                    </Badge>
                  </div>
                </div>
              </div>
              <PhoneBottomNav active="learn" />
            </PhoneFrame>

            {/* Screen 6: Online MCQ Exam */}
            <PhoneFrame label="6 · JEE Mock Test">
              <div className="flex-1 space-y-3.5 p-4">
                <div className="flex items-center gap-2">
                  <ArrowLeftIcon className="size-4 text-foreground" />
                  <p className="text-sm font-bold text-foreground">
                    JEE Mock Test – 01
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-linear-to-r from-primary to-brand-accent px-3.5 py-2.5 text-primary-foreground">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tabular-nums">
                    <ClockIcon className="size-3.5" />
                    24:36
                  </span>
                  <span className="text-[11px] font-medium">
                    Question 1 of 20
                  </span>
                </div>

                <Progress value={14} />

                <div className="space-y-2.5 pt-1">
                  <p className="text-xs font-semibold text-foreground">
                    What is the SI unit of force?
                  </p>
                  {[
                    ["A", "Joule", false],
                    ["B", "Newton", true],
                    ["C", "Watt", false],
                    ["D", "Pascal", false],
                  ].map(([letter, text, selected]) => (
                    <div
                      key={letter as string}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs",
                        selected
                          ? "border-2 border-primary bg-primary-soft font-semibold text-foreground"
                          : "border-border bg-surface-subtle text-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                          selected
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-secondary-foreground"
                        )}
                      >
                        {letter}
                      </span>
                      <span>{text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-border bg-card p-3">
                <Button variant="soft" size="sm" className="text-xs">
                  ← Previous
                </Button>
                <Button size="sm" className="text-xs">
                  Next →
                </Button>
              </div>
            </PhoneFrame>

            {/* Screen 7: Result Details */}
            <PhoneFrame label="7 · Result Details">
              <div className="flex-1 space-y-3.5 p-4">
                <div className="flex items-center gap-2">
                  <ArrowLeftIcon className="size-4 text-foreground" />
                  <p className="text-base font-bold text-foreground">
                    Result Details
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <FileTextIcon className="size-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-foreground">
                        JEE Mock Test – 01
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Mar 10, 2025 · Online
                      </p>
                    </div>
                  </div>
                  <Badge variant="success" className="px-2.5 py-1 text-[10px]">
                    Passed
                  </Badge>
                </div>

                <div className="grid grid-cols-[1.5fr_1fr] gap-2.5">
                  <div className="flex items-center gap-2 rounded-2xl border border-border bg-warning-soft/45 p-3">
                    <TrophyIcon className="size-6 shrink-0 text-warning" />
                    <div>
                      <p className="text-base font-bold tabular-nums leading-tight text-foreground">
                        144 / 200
                      </p>
                      <p className="text-[11px] font-medium tabular-nums text-muted-foreground">
                        72.0%
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-2xl bg-primary-soft p-2.5 text-center">
                    <p className="text-[10px] font-medium text-muted-foreground">
                      Rank
                    </p>
                    <p className="text-lg font-bold tabular-nums leading-tight text-foreground">
                      #3
                    </p>
                    <p className="text-[10px] text-muted-foreground">(Batch)</p>
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-border bg-card p-3.5">
                  <p className="text-xs font-bold text-foreground">
                    Subject-wise Marks
                  </p>
                  {[
                    ["Physics", "68 / 100", 68],
                    ["Chemistry", "71 / 100", 71],
                    ["Mathematics", "96 / 100", 96],
                  ].map(([subj, marks, pct]) => (
                    <div key={subj as string} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-foreground">
                          {subj}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {marks}{" "}
                          <strong className="ml-1 text-foreground">
                            {pct}%
                          </strong>
                        </span>
                      </div>
                      <Progress value={pct as number} />
                    </div>
                  ))}
                </div>
              </div>
              <PhoneBottomNav active="exams" />
            </PhoneFrame>

            {/* Screen 8: My Progress */}
            <PhoneFrame label="8 · My Progress">
              <div className="flex-1 space-y-3.5 p-4">
                <p className="text-lg font-bold tracking-tight text-foreground">
                  My Progress
                </p>

                <div className="flex gap-4 border-b border-border text-xs font-semibold">
                  <span className="border-b-2 border-primary pb-2 text-primary">
                    Overview
                  </span>
                  <span className="pb-2 text-muted-foreground">Subjects</span>
                  <span className="pb-2 text-muted-foreground">Exams</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-center">
                  <div className="rounded-2xl bg-success-soft p-3">
                    <p className="text-lg font-bold tabular-nums text-success-soft-foreground">
                      78%
                    </p>
                    <p className="text-[11px] font-medium text-foreground">
                      Avg. Score
                    </p>
                  </div>
                  <div className="rounded-2xl bg-info-soft p-3">
                    <p className="text-lg font-bold tabular-nums text-info-soft-foreground">
                      92%
                    </p>
                    <p className="text-[11px] font-medium text-foreground">
                      Attendance
                    </p>
                  </div>
                  <div className="rounded-2xl bg-purple-soft p-3">
                    <ClipboardListIcon className="mx-auto mb-1 size-4 text-purple-soft-foreground" />
                    <p className="text-[11px] font-medium text-foreground">
                      Assignments
                    </p>
                  </div>
                  <div className="rounded-2xl bg-warning-soft p-3">
                    <AwardIcon className="mx-auto mb-1 size-4 text-warning-soft-foreground" />
                    <p className="text-[11px] font-medium text-foreground">
                      Achievements
                    </p>
                  </div>
                </div>

                <PerformanceTrendChart />
              </div>
              <PhoneBottomNav active="progress" />
            </PhoneFrame>

            {/* Screen 9: My Achievements */}
            <PhoneFrame label="9 · My Achievements">
              <div className="flex-1 space-y-3.5 p-4">
                <div className="flex items-center gap-2">
                  <ArrowLeftIcon className="size-4 text-foreground" />
                  <p className="text-lg font-bold tracking-tight text-foreground">
                    My Achievements
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 rounded-2xl border border-border bg-card p-3">
                    <div className="flex items-start gap-2.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
                        <TrophyIcon className="size-5" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold text-foreground">
                          Rank 1 – Physics Unit Test
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          96% in Physics Unit Test
                        </p>
                      </div>
                    </div>
                    <Badge variant="warning" className="px-2 py-0.5 text-[9px]">
                      Featured
                    </Badge>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-card p-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
                      <MedalIcon className="size-5" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-foreground">
                        Top Performer
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Rank 3 in JEE Mock Test – 01
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Mar 10, 2025
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-card p-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
                      <StarIcon className="size-5" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-foreground">
                        Consistent Learner
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        90%+ in 3 consecutive tests
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Feb 28, 2025
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <PhoneBottomNav active="profile" />
            </PhoneFrame>

            {/* Frame 10: Mini Design System Card matching reference panel */}
            <PhoneFrame label="10 · Design System Card">
              <div className="flex-1 space-y-5 p-4">
                <p className="text-lg font-bold tracking-tight text-foreground">
                  Design System
                </p>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-foreground">
                    Color Palette
                  </p>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {CORE_SWATCHES.map((s) => (
                      <div key={s.name} className="space-y-1">
                        <div className={cn("h-10 w-full rounded-lg", s.cls)} />
                        <p className="text-[9px] font-semibold text-foreground">
                          {s.name}
                        </p>
                        <p className="font-mono text-[8px] text-muted-foreground">
                          {s.hex}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-foreground">
                    Typography (Inter)
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-xl font-semibold text-foreground">Aa</p>
                      <p className="text-[9px] font-semibold text-foreground">
                        Heading
                      </p>
                      <p className="font-mono text-[8px] text-muted-foreground">
                        24 / 600
                      </p>
                    </div>
                    <div>
                      <p className="text-base font-semibold text-foreground">
                        Aa
                      </p>
                      <p className="text-[9px] font-semibold text-foreground">
                        Title
                      </p>
                      <p className="font-mono text-[8px] text-muted-foreground">
                        18 / 600
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-normal text-foreground">Aa</p>
                      <p className="text-[9px] font-semibold text-foreground">
                        Body
                      </p>
                      <p className="font-mono text-[8px] text-muted-foreground">
                        14 / 400
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-semibold text-foreground">
                    Components
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="sm" className="text-xs">
                      Primary
                    </Button>
                    <Button variant="secondary" size="sm" className="text-xs">
                      Secondary
                    </Button>
                  </div>
                  <div className="flex flex-wrap justify-between gap-1">
                    <Badge variant="success" className="px-2 py-0.5 text-[10px]">
                      Completed
                    </Badge>
                    <Badge variant="warning" className="px-2 py-0.5 text-[10px]">
                      Pending
                    </Badge>
                    <Badge variant="error" className="px-2 py-0.5 text-[10px]">
                      Overdue
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={72} className="flex-1" />
                    <span className="text-[10px] font-semibold tabular-nums text-foreground">
                      72%
                    </span>
                  </div>
                </div>
              </div>
            </PhoneFrame>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground">
          <span>
            Tokens derived from{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
              design/system/student-portal-reference.jpg
            </code>
          </span>
          <span>Light · Dark · System enabled via semantic CSS variables</span>
        </footer>
      </main>
    </div>
  )
}
