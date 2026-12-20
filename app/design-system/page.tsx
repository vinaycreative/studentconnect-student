import type { Metadata } from "next"
import Link from "next/link"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  AwardIcon,
  BarChart3Icon,
  BookOpenIcon,
  CalendarCheckIcon,
  CalendarIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  ClipboardListIcon,
  EyeIcon,
  FileTextIcon,
  FlaskConicalIcon,
  HomeIcon,
  InboxIcon,
  Loader2Icon,
  LockIcon,
  RefreshCwIcon,
  TrophyIcon,
  UserIcon,
  WalletIcon,
} from "lucide-react"

import { BrandLogo } from "@/components/common/brand-logo"
import { ThemeModeSwitcher } from "@/components/common/theme-mode-switcher"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Design System — StudentConnect Student Portal",
  description:
    "Semantic color tokens, Inter typography, radii, UI primitives, and mobile-first specimens.",
}

const COLOR_SWATCHES = [
  { name: "Primary", token: "bg-primary", meta: "Indigo CTA / Active" },
  { name: "Primary Soft", token: "bg-primary-soft border border-border", meta: "Hero / Selected tint" },
  { name: "Brand Accent", token: "bg-brand-accent", meta: "Logo / Gradient end" },
  { name: "Success", token: "bg-success", meta: "Passed / Completed" },
  { name: "Warning", token: "bg-warning", meta: "Pending / Featured" },
  { name: "Error", token: "bg-error", meta: "Overdue / Due" },
  { name: "Info", token: "bg-info", meta: "Informational" },
  { name: "Background", token: "bg-background border border-border", meta: "Page canvas" },
  { name: "Card", token: "bg-card border border-border", meta: "Surface" },
  { name: "Muted", token: "bg-muted border border-border", meta: "Subtle tracks" },
  { name: "Border", token: "bg-border", meta: "Hairlines" },
  { name: "Foreground", token: "bg-foreground", meta: "Primary ink" },
] as const

const RADIUS_TOKENS = [
  { name: "rounded-lg", value: "12px", usage: "Nested chips, small buttons" },
  { name: "rounded-xl", value: "16px", usage: "Buttons, inputs, icon tiles" },
  { name: "rounded-2xl", value: "20px", usage: "Cards, sheets, dialogs" },
  { name: "rounded-full", value: "9999px", usage: "Badges, progress, avatars" },
] as const

const SPACING_TOKENS = [
  { name: "4px", token: "w-1", cls: "gap-1 / p-1" },
  { name: "8px", token: "w-2", cls: "gap-2 / p-2" },
  { name: "12px", token: "w-3", cls: "gap-3 / p-3" },
  { name: "16px", token: "w-4", cls: "gap-4 / p-4" },
  { name: "24px", token: "w-6", cls: "gap-6 / p-6" },
  { name: "32px", token: "w-8", cls: "gap-8 / p-8" },
] as const

const NAV_SPECIMEN = [
  { label: "Home", icon: HomeIcon, active: true },
  { label: "Learn", icon: BookOpenIcon, active: false },
  { label: "Exams", icon: FileTextIcon, active: false },
  { label: "Progress", icon: BarChart3Icon, active: false },
  { label: "Profile", icon: UserIcon, active: false },
] as const

function SectionHeader({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="space-y-1">
      <h2 className="text-lg font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

export default function DesignSystemPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "shrink-0"
              )}
              aria-label="Back to home"
            >
              <ArrowLeftIcon className="size-4" />
            </Link>
            <BrandLogo size="sm" />
          </div>
          <ThemeModeSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 md:px-6">
        <section className="space-y-3">
          <Badge variant="default">Design System Showcase</Badge>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              Student Portal Design Foundation
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Reference-driven semantic tokens, Inter typography, radii,
              mobile-first primitives, and data-state specimens supporting
              Light, Dark, and System themes.
            </p>
          </div>
        </section>

        {/* Brand & Theme */}
        <section className="space-y-4">
          <SectionHeader
            title="Brand Identity"
            description="Default StudentConnect mark. Active institute branding overrides primary tokens when backend metadata is available."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-6">
              <CardContent className="flex items-center justify-between p-0">
                <BrandLogo size="md" layout="horizontal" />
                <Badge variant="info">Horizontal</Badge>
              </CardContent>
            </Card>
            <Card className="p-6">
              <CardContent className="flex items-center justify-between p-0">
                <BrandLogo size="lg" layout="stacked" />
                <Badge variant="secondary">Stacked</Badge>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Color Palette */}
        <section className="space-y-4">
          <SectionHeader
            title="Semantic Color Palette"
            description="Use semantic classes only — never hardcode hex colors inside feature components."
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {COLOR_SWATCHES.map((swatch) => (
              <Card key={swatch.name} className="overflow-hidden py-0">
                <div className={cn("h-16 w-full", swatch.token)} />
                <div className="space-y-0.5 p-3">
                  <p className="text-sm font-semibold text-card-foreground">
                    {swatch.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{swatch.meta}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Typography */}
        <section className="space-y-4">
          <SectionHeader
            title="Typography (Inter)"
            description="Configured via next/font/google with tabular numerals for marks, ranks, fees, and timers."
          />
          <Card className="p-6">
            <CardContent className="space-y-5 p-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
                <p className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                  144 / 200
                </p>
                <span className="font-mono text-xs text-muted-foreground">
                  Display / Score · 30px · 700 · tabular-nums
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
                <p className="text-2xl font-semibold tracking-tight text-foreground">
                  Welcome Back
                </p>
                <span className="font-mono text-xs text-muted-foreground">
                  Heading · 24px · 600
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
                <p className="text-lg font-semibold tracking-tight text-foreground">
                  My Courses &amp; Schedule
                </p>
                <span className="font-mono text-xs text-muted-foreground">
                  Title · 18px · 600
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
                <p className="text-sm text-foreground">
                  Review your upcoming lectures, assignments, and official
                  examination results in one mobile-first workspace.
                </p>
                <span className="font-mono text-xs text-muted-foreground">
                  Body · 14px · 400
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Caption · Due Mar 22, 2025 · Batch A
                </p>
                <span className="font-mono text-xs text-muted-foreground">
                  Caption · 12px · 500
                </span>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Buttons */}
        <section className="space-y-4">
          <SectionHeader
            title="Buttons"
            description="44px default height for comfortable mobile touch targets."
          />
          <Card className="p-6">
            <CardContent className="space-y-5 p-0">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="default">Primary Action</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="soft">Soft Tonal</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Destructive</Button>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <Button size="sm">Small (36px)</Button>
                <Button size="default">Default (44px)</Button>
                <Button size="lg">
                  <span>Large (48px)</span>
                  <ArrowRightIcon className="size-4" />
                </Button>
                <Button disabled>
                  <Loader2Icon className="size-4 animate-spin" />
                  <span>Loading</span>
                </Button>
                <Button variant="secondary" disabled>
                  Disabled
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Inputs */}
        <section className="space-y-4">
          <SectionHeader
            title="Inputs &amp; Form States"
            description="Visible focus ring, icon slot support, disabled state, and invalid error state."
          />
          <Card className="p-6">
            <CardContent className="grid gap-5 p-0 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ds-student-id">Student ID</Label>
                <div className="relative">
                  <UserIcon
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="ds-student-id"
                    placeholder="Enter student ID"
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-password">Password</Label>
                <div className="relative">
                  <LockIcon
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="ds-password"
                    type="password"
                    placeholder="Enter password"
                    className="pr-10 pl-10"
                  />
                  <EyeIcon
                    className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-error">Validation Error</Label>
                <Input
                  id="ds-error"
                  defaultValue="invalid-code"
                  aria-invalid="true"
                />
                <p className="text-xs font-medium text-error-soft-foreground">
                  Enter a valid student code.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-disabled">Disabled Field</Label>
                <Input id="ds-disabled" value="Read-only value" disabled />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Badges & Progress */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <SectionHeader
              title="Status Badges &amp; Distinctions"
              description="Soft pill badges for status and explicit Formal vs. Practice labels."
            />
            <Card className="p-6">
              <CardContent className="space-y-4 p-0">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="success">Completed</Badge>
                  <Badge variant="success">Submitted</Badge>
                  <Badge variant="success">Evaluated</Badge>
                  <Badge variant="success">Passed</Badge>
                  <Badge variant="warning">Pending</Badge>
                  <Badge variant="warning">Featured</Badge>
                  <Badge variant="error">Overdue</Badge>
                  <Badge variant="info">Upcoming</Badge>
                  <Badge variant="default">Active</Badge>
                  <Badge variant="secondary">Draft</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Badge variant="solid">Official Exam</Badge>
                  <Badge variant="info">Practice Test</Badge>
                  <span className="text-xs text-muted-foreground">
                    Always keep formal results separate from practice metrics.
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <SectionHeader
              title="Progress Indicators"
              description="Rounded pill tracks with smooth transitions and tabular percentages."
            />
            <Card className="p-6">
              <CardContent className="space-y-5 p-0">
                <Progress value={72}>
                  <ProgressLabel>Course Progress</ProgressLabel>
                  <ProgressValue />
                </Progress>
                <Progress value={92}>
                  <ProgressLabel>Attendance Rate</ProgressLabel>
                  <ProgressValue />
                </Progress>
                <Progress value={58}>
                  <ProgressLabel>Syllabus Completed</ProgressLabel>
                  <ProgressValue />
                </Progress>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Reference Card Specimens */}
        <section className="space-y-4">
          <SectionHeader
            title="Card &amp; Pattern Specimens"
            description="Visual primitives modeled on the reference sheet using static sample data (not connected to APIs)."
          />
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Soft Indigo Hero Specimen */}
            <Card className="border-primary/15 bg-gradient-to-br from-primary-soft to-card p-5">
              <CardContent className="flex items-center justify-between gap-4 p-0">
                <div className="space-y-1.5">
                  <Badge variant="solid" className="gap-1.5">
                    <CalendarIcon className="size-3" />
                    Next Lecture
                  </Badge>
                  <p className="text-base font-semibold text-foreground">
                    Physics — Laws of Motion
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Today, 10:30 AM · Room 101
                  </p>
                </div>
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <ChevronRightIcon className="size-5" />
                </div>
              </CardContent>
            </Card>

            {/* Achievement Specimen */}
            <Card className="p-5">
              <CardContent className="flex items-start justify-between gap-3 p-0">
                <div className="flex items-start gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground">
                    <TrophyIcon className="size-5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-card-foreground">
                      Rank 1 — Physics Unit Test
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      96% in Physics Unit Test · Official Exam
                    </p>
                  </div>
                </div>
                <Badge variant="warning">Featured</Badge>
              </CardContent>
            </Card>
          </div>

          {/* KPI Metric Tiles */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card className="p-4">
              <CardContent className="space-y-3 p-0">
                <div className="flex size-10 items-center justify-center rounded-xl bg-success-soft text-success-soft-foreground">
                  <CalendarCheckIcon className="size-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Attendance</p>
                  <p className="text-lg font-semibold tabular-nums text-success-soft-foreground">
                    92%
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="p-4">
              <CardContent className="space-y-3 p-0">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <ClipboardListIcon className="size-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Assignments</p>
                  <p className="text-lg font-semibold tabular-nums text-foreground">
                    3 Pending
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="p-4">
              <CardContent className="space-y-3 p-0">
                <div className="flex size-10 items-center justify-center rounded-xl bg-error-soft text-error-soft-foreground">
                  <FileTextIcon className="size-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Examinations</p>
                  <p className="text-lg font-semibold tabular-nums text-error-soft-foreground">
                    1 Upcoming
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="p-4">
              <CardContent className="space-y-3 p-0">
                <div className="flex size-10 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground">
                  <WalletIcon className="size-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Fees</p>
                  <p className="text-lg font-semibold tabular-nums text-warning-soft-foreground">
                    ₹12,500 Due
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Course & MCQ Option Specimens */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <CardContent className="space-y-3 p-0">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-info-soft text-info-soft-foreground">
                    <FlaskConicalIcon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-card-foreground">
                      JEE Preparation
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Batch: JEE A
                    </p>
                  </div>
                  <ChevronRightIcon className="size-4 text-muted-foreground" />
                </div>
                <Progress value={72}>
                  <ProgressLabel className="text-xs text-muted-foreground">
                    Progress
                  </ProgressLabel>
                  <ProgressValue className="text-xs font-semibold text-foreground" />
                </Progress>
              </CardContent>
            </Card>

            <Card className="p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle className="text-sm">
                  MCQ Option Selection State
                </CardTitle>
                <CardDescription className="text-xs">
                  Selected option uses Primary Soft surface and Primary border.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 p-0">
                <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm">
                  <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                    A
                  </span>
                  <span className="text-foreground">Joule</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl border-2 border-primary bg-primary-soft px-3.5 py-2.5 text-sm">
                  <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    B
                  </span>
                  <span className="font-semibold text-primary-soft-foreground">
                    Newton
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Spacing & Radius */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <SectionHeader
              title="Border Radius"
              description="Soft, friendly rounded geometry across controls and containers."
            />
            <Card className="p-5">
              <CardContent className="grid grid-cols-2 gap-3 p-0">
                {RADIUS_TOKENS.map((item) => (
                  <div
                    key={item.name}
                    className="space-y-2 rounded-xl border border-border bg-background p-3"
                  >
                    <div
                      className={cn(
                        "h-10 w-full border-2 border-primary bg-primary-soft",
                        item.name
                      )}
                    />
                    <div>
                      <p className="font-mono text-xs font-semibold text-foreground">
                        {item.value}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.usage}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <SectionHeader
              title="Spacing Scale"
              description="Consistent spacing steps aligned to Tailwind defaults."
            />
            <Card className="p-5">
              <CardContent className="space-y-3 p-0">
                {SPACING_TOKENS.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 font-mono text-xs font-semibold tabular-nums text-foreground">
                        {item.name}
                      </span>
                      <div className={cn("h-3 rounded-sm bg-primary", item.token)} />
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {item.cls}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Data States */}
        <section className="space-y-4">
          <SectionHeader
            title="Data States"
            description="Every API-backed screen must render Loading, Empty, and Error states."
          />
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-5">
              <CardContent className="space-y-3 p-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Loading
                </p>
                <div className="space-y-2.5 animate-pulse">
                  <div className="h-4 w-2/3 rounded-md bg-muted" />
                  <div className="h-3 w-full rounded-md bg-muted" />
                  <div className="h-3 w-4/5 rounded-md bg-muted" />
                  <div className="h-9 w-full rounded-xl bg-muted" />
                </div>
              </CardContent>
            </Card>

            <Card className="p-5 text-center">
              <CardContent className="flex flex-col items-center justify-center gap-2.5 p-0">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <InboxIcon className="size-5" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  No assignments yet
                </p>
                <p className="text-xs text-muted-foreground">
                  New coursework from your teachers will appear here.
                </p>
              </CardContent>
            </Card>

            <Card className="p-5 text-center">
              <CardContent className="flex flex-col items-center justify-center gap-2.5 p-0">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-error-soft text-error-soft-foreground">
                  <AlertCircleIcon className="size-5" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  Unable to load data
                </p>
                <p className="text-xs text-muted-foreground">
                  Please check your connection and try again.
                </p>
                <Button variant="secondary" size="sm" className="mt-1">
                  <RefreshCwIcon className="size-3.5" />
                  Retry
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Mobile Bottom Navigation Specimen */}
        <section className="space-y-4">
          <SectionHeader
            title="Mobile Bottom Navigation (Specimen)"
            description="5-tab primary navigation pattern for mobile viewports; expands to a sidebar rail on desktop."
          />
          <Card className="mx-auto max-w-md p-2">
            <nav
              aria-label="Mobile navigation specimen"
              className="grid grid-cols-5 gap-1"
            >
              {NAV_SPECIMEN.map(({ label, icon: Icon, active }) => (
                <div
                  key={label}
                  className={cn(
                    "flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  <div
                    className={cn(
                      "flex size-7 items-center justify-center rounded-lg",
                      active && "bg-primary text-primary-foreground"
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <span>{label}</span>
                </div>
              ))}
            </nav>
          </Card>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <CheckCircle2Icon className="size-3.5 text-success" />
            <span>Tokens verified for Light, Dark &amp; System themes</span>
          </div>
          <div className="flex items-center gap-1.5">
            <AwardIcon className="size-3.5 text-warning" />
            <span>StudentConnect — Student Portal</span>
          </div>
        </footer>
      </main>
    </div>
  )
}
