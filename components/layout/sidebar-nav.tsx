"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ArrowLeftRightIcon,
  BellIcon,
  BookOpenIcon,
  CalendarCheck2Icon,
  CheckIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  ClipboardCheckIcon,
  IdCardIcon,
  LayoutGridIcon,
  Loader2Icon,
  LogOutIcon,
  MegaphoneIcon,
  MonitorIcon,
  MoonIcon,
  MoreVerticalIcon,
  SettingsIcon,
  SunIcon,
  TrendingUpIcon,
  UserIcon,
  WalletIcon,
} from "lucide-react"
import { useTheme } from "next-themes"

import { BrandLogo } from "@/components/common/brand-logo"
import { StudentAvatar } from "@/components/common/student-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { StudentAccountSummary } from "@/features/auth/types"
import { InstituteAvatar } from "@/features/institutes/components/institute-avatar"
import type {
  InstituteFeatureKey,
  StudentInstituteContext,
  StudentInstituteMembership,
} from "@/features/institutes/types"
import { cn } from "@/lib/utils"

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: MonitorIcon },
] as const

const emptySubscribe = () => () => {}

type SidebarChildItem = {
  id: string
  label: string
  href: string
  isActive: (pathname: string) => boolean
}

type SidebarGroupId = "learn" | "examinations" | "progress"

type SidebarNavProps = {
  institute: StudentInstituteContext["institute"]
  student: StudentInstituteContext["student"]
  account: StudentAccountSummary | null
  eligibleMemberships: StudentInstituteMembership[]
  isTransitioning: boolean
  switchingInstituteId: string | null
  isLoggingOut: boolean
  unreadNotificationCount: number
  hasEntitlement: (key: InstituteFeatureKey) => boolean
  onSwitchInstitute: (instituteId: string) => void
  onViewAllInstitutes: () => void
  onLogout: () => void
}

const LEARN_CHILDREN: readonly SidebarChildItem[] = [
  {
    id: "courses",
    label: "My Courses",
    href: "/learn",
    isActive: (pathname) =>
      pathname === "/learn" ||
      pathname.startsWith("/learn/courses/") ||
      pathname.startsWith("/learn/batches/"),
  },
  {
    id: "schedule",
    label: "Lecture Schedule",
    href: "/learn/schedule",
    isActive: (pathname) =>
      pathname === "/learn/schedule" ||
      pathname.startsWith("/learn/schedule/") ||
      pathname === "/learn/timetable" ||
      pathname.startsWith("/learn/timetable/"),
  },
  {
    id: "materials",
    label: "Academic Materials",
    href: "/learn/materials",
    isActive: (pathname) =>
      pathname === "/learn/materials" ||
      pathname.startsWith("/learn/materials/"),
  },
  {
    id: "assignments",
    label: "Assignments",
    href: "/learn/assignments",
    isActive: (pathname) =>
      pathname === "/learn/assignments" ||
      pathname.startsWith("/learn/assignments/"),
  },
]

const EXAM_CHILDREN: readonly SidebarChildItem[] = [
  {
    id: "my-exams",
    label: "My Examinations",
    href: "/exams",
    isActive: (pathname) =>
      pathname === "/exams" ||
      (pathname.startsWith("/exams/") &&
        !pathname.startsWith("/exams/practice") &&
        !pathname.startsWith("/exams/results")),
  },
  {
    id: "practice-tests",
    label: "Practice Tests",
    href: "/exams/practice",
    isActive: (pathname) =>
      pathname === "/exams/practice" ||
      pathname.startsWith("/exams/practice/"),
  },
  {
    id: "results",
    label: "Results",
    href: "/exams/results",
    isActive: (pathname) =>
      pathname === "/exams/results" ||
      pathname.startsWith("/exams/results/"),
  },
]

const PROGRESS_CHILDREN: readonly SidebarChildItem[] = [
  {
    id: "performance",
    label: "My Progress",
    href: "/progress",
    isActive: (pathname) => pathname === "/progress",
  },
  {
    id: "rankings",
    label: "Rankings",
    href: "/progress/rankings",
    isActive: (pathname) =>
      pathname === "/progress/rankings" ||
      pathname.startsWith("/progress/rankings/"),
  },
  {
    id: "rewards",
    label: "Rewards & Achievements",
    href: "/progress/rewards",
    isActive: (pathname) =>
      pathname === "/progress/rewards" ||
      pathname.startsWith("/progress/rewards/") ||
      pathname.startsWith("/progress/achievements/"),
  },
]

export function SidebarNav({
  institute,
  student,
  account,
  eligibleMemberships,
  isTransitioning,
  switchingInstituteId,
  isLoggingOut,
  unreadNotificationCount,
  hasEntitlement,
  onSwitchInstitute,
  onViewAllInstitutes,
  onLogout,
}: SidebarNavProps) {
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )

  const [expandedGroups, setExpandedGroups] = React.useState<
    Record<SidebarGroupId, boolean>
  >({
    learn: true,
    examinations: true,
    progress: true,
  })

  const toggleGroup = (id: SidebarGroupId) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const academicEnabled = hasEntitlement("academic.enabled")
  const feesEnabled = hasEntitlement("fees.enabled")
  const canSwitchInstitute = eligibleMemberships.length > 1

  const isDashboardActive = pathname === "/home" || pathname.startsWith("/home/")
  const isAttendanceActive =
    pathname === "/learn/attendance" ||
    pathname.startsWith("/learn/attendance/")
  const isLearnGroupActive =
    (pathname === "/learn" || pathname.startsWith("/learn/")) &&
    !isAttendanceActive
  const isExamsGroupActive =
    pathname === "/exams" || pathname.startsWith("/exams/")
  const isProgressGroupActive =
    pathname === "/progress" || pathname.startsWith("/progress/")
  const isFeesActive = pathname === "/fees" || pathname.startsWith("/fees/")
  const isNotificationsActive =
    pathname === "/notifications" || pathname.startsWith("/notifications/")
  const isAnnouncementsActive =
    pathname === "/announcements" || pathname.startsWith("/announcements/")
  const isNotificationPrefsActive =
    pathname === "/settings/notifications" ||
    pathname.startsWith("/settings/notifications/")
  const isProfileActive =
    pathname === "/profile" || pathname.startsWith("/profile/")

  const studentFullName = [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ")
  const accountIdentifier = account?.email ?? account?.login_code ?? null

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card pl-[env(safe-area-inset-left)] lg:flex"
    >
      {/* Brand header */}
      <div className="shrink-0 px-4 pt-5 pb-3">
        <Link
          href="/home"
          className="inline-flex rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <BrandLogo size="sm" />
        </Link>
      </div>

      {/* Institute switcher box */}
      <div className="shrink-0 px-3 pb-4">
        {canSwitchInstitute ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={isTransitioning}
              aria-label={`Active institute: ${institute.name}. Switch institute`}
              className="flex min-h-12 w-full min-w-0 items-center gap-2.5 rounded-xl border border-border bg-surface-subtle px-2.5 py-2 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-65"
            >
              <InstituteAvatar
                name={institute.name}
                logoUrl={institute.branding.logo_url}
                size="sm"
                className="size-8 rounded-lg text-[11px]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold leading-tight text-foreground">
                  {institute.name}
                </p>
                <p className="truncate text-[11px] leading-tight text-muted-foreground">
                  Switch institute
                </p>
              </div>
              {isTransitioning ? (
                <Loader2Icon
                  className="size-3.5 shrink-0 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
              ) : (
                <ChevronsUpDownIcon
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="start"
              side="bottom"
              sideOffset={6}
              className="w-60"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel>Switch institute</DropdownMenuLabel>
                {eligibleMemberships.map((membership) => {
                  const isCurrent = membership.institute_id === institute.id
                  const isPending =
                    switchingInstituteId === membership.institute_id
                  return (
                    <DropdownMenuItem
                      key={membership.student_id}
                      disabled={isTransitioning || isCurrent}
                      onClick={() => onSwitchInstitute(membership.institute_id)}
                      className="justify-between"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <InstituteAvatar
                          name={membership.institute_name}
                          logoUrl={membership.logo_url}
                          size="sm"
                          className="size-7 rounded-lg text-[10px]"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">
                            {membership.institute_name ?? "Unnamed Institute"}
                          </span>
                          <span className="block font-mono text-[11px] font-normal text-muted-foreground tabular-nums">
                            {membership.student_code}
                          </span>
                        </span>
                      </span>
                      {isPending ? (
                        <Loader2Icon
                          className="size-4 shrink-0 animate-spin text-primary"
                          aria-hidden="true"
                        />
                      ) : isCurrent ? (
                        <CheckIcon
                          className="size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      ) : null}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isTransitioning}
                onClick={onViewAllInstitutes}
              >
                <ArrowLeftRightIcon className="size-4" aria-hidden="true" />
                <span>All institutes</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div className="flex min-h-12 w-full min-w-0 items-center gap-2.5 rounded-xl border border-border bg-surface-subtle px-2.5 py-2">
            <InstituteAvatar
              name={institute.name}
              logoUrl={institute.branding.logo_url}
              size="sm"
              className="size-8 rounded-lg text-[11px]"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold leading-tight text-foreground">
                {institute.name}
              </p>
              <p className="truncate text-[11px] leading-tight text-muted-foreground">
                Active institute
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Scrollable menu sections */}
      <nav
        aria-label="Main navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 pb-4"
      >
        {/* WORKSPACE section */}
        <div className="space-y-1">
          <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Workspace
          </p>

          <Link
            href="/home"
            aria-current={isDashboardActive ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              isDashboardActive
                ? "bg-primary font-semibold text-primary-foreground shadow-xs dark:shadow-none"
                : "text-foreground/85 hover:bg-muted hover:text-foreground"
            )}
          >
            <LayoutGridIcon
              className={cn(
                "size-4 shrink-0",
                !isDashboardActive && "text-muted-foreground"
              )}
              aria-hidden="true"
            />
            <span className="truncate">Dashboard</span>
          </Link>

          {academicEnabled ? (
            <>
              {/* Learn collapsible group */}
              <div className="pt-0.5">
                <button
                  type="button"
                  aria-expanded={expandedGroups.learn}
                  onClick={() => toggleGroup("learn")}
                  className={cn(
                    "flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    isLearnGroupActive
                      ? "font-semibold text-foreground"
                      : "text-foreground/85 hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <BookOpenIcon
                      className={cn(
                        "size-4 shrink-0",
                        isLearnGroupActive
                          ? "text-primary"
                          : "text-muted-foreground"
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">Learn</span>
                  </span>
                  <ChevronDownIcon
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
                      !expandedGroups.learn && "-rotate-90"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {expandedGroups.learn ? (
                  <ul className="mt-0.5 space-y-0.5 pl-9">
                    {LEARN_CHILDREN.map((child) => {
                      const active = child.isActive(pathname)
                      return (
                        <li key={child.id}>
                          <Link
                            href={child.href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-9 items-center rounded-lg px-2.5 py-1.5 text-[13px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                              active
                                ? "bg-primary-soft font-semibold text-primary-soft-foreground"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                          >
                            <span className="truncate">{child.label}</span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                ) : null}
              </div>

              {/* Attendance */}
              <Link
                href="/learn/attendance"
                aria-current={isAttendanceActive ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                  isAttendanceActive
                    ? "bg-primary font-semibold text-primary-foreground shadow-xs dark:shadow-none"
                    : "text-foreground/85 hover:bg-muted hover:text-foreground"
                )}
              >
                <CalendarCheck2Icon
                  className={cn(
                    "size-4 shrink-0",
                    !isAttendanceActive && "text-muted-foreground"
                  )}
                  aria-hidden="true"
                />
                <span className="truncate">Attendance</span>
              </Link>

              {/* Examinations collapsible group */}
              <div className="pt-0.5">
                <button
                  type="button"
                  aria-expanded={expandedGroups.examinations}
                  onClick={() => toggleGroup("examinations")}
                  className={cn(
                    "flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    isExamsGroupActive
                      ? "font-semibold text-foreground"
                      : "text-foreground/85 hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <ClipboardCheckIcon
                      className={cn(
                        "size-4 shrink-0",
                        isExamsGroupActive
                          ? "text-primary"
                          : "text-muted-foreground"
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">Examinations</span>
                  </span>
                  <ChevronDownIcon
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
                      !expandedGroups.examinations && "-rotate-90"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {expandedGroups.examinations ? (
                  <ul className="mt-0.5 space-y-0.5 pl-9">
                    {EXAM_CHILDREN.map((child) => {
                      const active = child.isActive(pathname)
                      return (
                        <li key={child.id}>
                          <Link
                            href={child.href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-9 items-center rounded-lg px-2.5 py-1.5 text-[13px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                              active
                                ? "bg-primary-soft font-semibold text-primary-soft-foreground"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                          >
                            <span className="truncate">{child.label}</span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                ) : null}
              </div>

              {/* Progress collapsible group */}
              <div className="pt-0.5">
                <button
                  type="button"
                  aria-expanded={expandedGroups.progress}
                  onClick={() => toggleGroup("progress")}
                  className={cn(
                    "flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    isProgressGroupActive
                      ? "font-semibold text-foreground"
                      : "text-foreground/85 hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <TrendingUpIcon
                      className={cn(
                        "size-4 shrink-0",
                        isProgressGroupActive
                          ? "text-primary"
                          : "text-muted-foreground"
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">Progress</span>
                  </span>
                  <ChevronDownIcon
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
                      !expandedGroups.progress && "-rotate-90"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {expandedGroups.progress ? (
                  <ul className="mt-0.5 space-y-0.5 pl-9">
                    {PROGRESS_CHILDREN.map((child) => {
                      const active = child.isActive(pathname)
                      return (
                        <li key={child.id}>
                          <Link
                            href={child.href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-9 items-center rounded-lg px-2.5 py-1.5 text-[13px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                              active
                                ? "bg-primary-soft font-semibold text-primary-soft-foreground"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                          >
                            <span className="truncate">{child.label}</span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                ) : null}
              </div>
            </>
          ) : null}

          {/* Fees & Receipts */}
          {feesEnabled ? (
            <Link
              href="/fees"
              aria-current={isFeesActive ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                isFeesActive
                  ? "bg-primary font-semibold text-primary-foreground shadow-xs dark:shadow-none"
                  : "text-foreground/85 hover:bg-muted hover:text-foreground"
              )}
            >
              <WalletIcon
                className={cn(
                  "size-4 shrink-0",
                  !isFeesActive && "text-muted-foreground"
                )}
                aria-hidden="true"
              />
              <span className="truncate">Fees &amp; Receipts</span>
            </Link>
          ) : null}
        </div>

        {/* ACCOUNT section */}
        <div className="space-y-1 border-t border-border pt-4">
          <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Account
          </p>

          <Link
            href="/notifications"
            aria-current={isNotificationsActive ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              isNotificationsActive
                ? "bg-primary-soft font-semibold text-primary-soft-foreground"
                : "text-foreground/85 hover:bg-muted hover:text-foreground"
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <BellIcon
                className={cn(
                  "size-4 shrink-0",
                  isNotificationsActive
                    ? "text-primary"
                    : "text-muted-foreground"
                )}
                aria-hidden="true"
              />
              <span className="truncate">Notifications</span>
            </span>
            {unreadNotificationCount > 0 ? (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary-foreground tabular-nums">
                {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
              </span>
            ) : null}
          </Link>

          <Link
            href="/announcements"
            aria-current={isAnnouncementsActive ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              isAnnouncementsActive
                ? "bg-primary-soft font-semibold text-primary-soft-foreground"
                : "text-foreground/85 hover:bg-muted hover:text-foreground"
            )}
          >
            <MegaphoneIcon
              className={cn(
                "size-4 shrink-0",
                isAnnouncementsActive
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
              aria-hidden="true"
            />
            <span className="truncate">Announcements</span>
          </Link>

          <Link
            href="/settings/notifications"
            aria-current={isNotificationPrefsActive ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              isNotificationPrefsActive
                ? "bg-primary-soft font-semibold text-primary-soft-foreground"
                : "text-foreground/85 hover:bg-muted hover:text-foreground"
            )}
          >
            <SettingsIcon
              className={cn(
                "size-4 shrink-0",
                isNotificationPrefsActive
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
              aria-hidden="true"
            />
            <span className="truncate">Notification Preferences</span>
          </Link>

          <Link
            href="/profile"
            aria-current={isProfileActive ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              isProfileActive
                ? "bg-primary-soft font-semibold text-primary-soft-foreground"
                : "text-foreground/85 hover:bg-muted hover:text-foreground"
            )}
          >
            <UserIcon
              className={cn(
                "size-4 shrink-0",
                isProfileActive ? "text-primary" : "text-muted-foreground"
              )}
              aria-hidden="true"
            />
            <span className="truncate">My Profile</span>
          </Link>

          <Link
            href="/profile#digital-id-card"
            className="flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-foreground/85 transition-colors duration-150 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <IdCardIcon
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span className="truncate">Digital ID Card</span>
          </Link>
        </div>
      </nav>

      {/* Bottom student profile card & account menu */}
      <div className="shrink-0 border-t border-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Account menu for ${studentFullName}`}
            className="flex min-h-12 w-full min-w-0 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <StudentAvatar
              name={studentFullName}
              photoUrl={student.photo_url}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-tight text-foreground">
                {studentFullName}
              </p>
              <p className="truncate text-xs leading-tight text-muted-foreground">
                Student
              </p>
            </div>
            <MoreVerticalIcon
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="start"
            side="top"
            sideOffset={8}
            className="w-64"
          >
            <div className="px-2.5 py-2">
              <p className="truncate text-sm font-semibold text-foreground">
                {studentFullName}
              </p>
              <p className="truncate font-mono text-xs text-muted-foreground tabular-nums">
                {student.student_code}
              </p>
              {accountIdentifier ? (
                <p className="truncate text-xs text-muted-foreground">
                  {accountIdentifier}
                </p>
              ) : null}
            </div>

            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuLabel>Theme</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={mounted ? (theme ?? "system") : "system"}
                onValueChange={(value) => {
                  if (
                    value === "light" ||
                    value === "dark" ||
                    value === "system"
                  ) {
                    setTheme(value)
                  }
                }}
              >
                {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                  <DropdownMenuRadioItem key={value} value={value}>
                    <Icon
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              variant="destructive"
              disabled={isLoggingOut}
              onClick={onLogout}
            >
              {isLoggingOut ? (
                <Loader2Icon
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <LogOutIcon className="size-4" aria-hidden="true" />
              )}
              <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  )
}
