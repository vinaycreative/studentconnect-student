"use client"

import { usePathname } from "next/navigation"

import { getActiveNavItem } from "@/config/navigation"
import { ThemeModeSwitcher } from "@/components/common/theme-mode-switcher"
import { AccountMenu } from "@/components/layout/account-menu"
import type { StudentAccountSummary } from "@/features/auth/types"
import { InstituteAvatar } from "@/features/institutes/components/institute-avatar"
import type {
  StudentInstituteContext,
  StudentInstituteMembership,
} from "@/features/institutes/types"
import { NotificationBellMenu } from "@/features/notifications/components/notification-bell-menu"

type AppHeaderProps = {
  institute: StudentInstituteContext["institute"]
  student: StudentInstituteContext["student"]
  account: StudentAccountSummary | null
  eligibleMemberships: StudentInstituteMembership[]
  isTransitioning: boolean
  switchingInstituteId: string | null
  isLoggingOut: boolean
  unreadNotificationCount?: number
  unreadNotificationCountLoading?: boolean
  unreadNotificationCountError?: boolean
  onSwitchInstitute: (instituteId: string) => void
  onViewAllInstitutes: () => void
  onLogout: () => void
}

export function getHeaderSectionTitle(pathname: string): string {
  const activeItem = getActiveNavItem(pathname)
  if (activeItem) {
    return activeItem.label
  }
  if (pathname === "/fees" || pathname.startsWith("/fees/")) {
    return "Fees & Receipts"
  }
  if (
    pathname === "/notifications" ||
    pathname.startsWith("/notifications/")
  ) {
    return "Notifications"
  }
  if (
    pathname === "/announcements" ||
    pathname.startsWith("/announcements/")
  ) {
    return "Announcements"
  }
  if (
    pathname === "/settings/notifications" ||
    pathname.startsWith("/settings/notifications/")
  ) {
    return "Notification Preferences"
  }
  return "Student Portal"
}

export function AppHeader({
  institute,
  student,
  account,
  eligibleMemberships,
  isTransitioning,
  switchingInstituteId,
  isLoggingOut,
  unreadNotificationCount,
  unreadNotificationCountLoading = false,
  unreadNotificationCountError = false,
  onSwitchInstitute,
  onViewAllInstitutes,
  onLogout,
}: AppHeaderProps) {
  const pathname = usePathname()
  const sectionTitle = getHeaderSectionTitle(pathname)

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 lg:h-16 lg:px-8">
        {/* Left: Institute identity on mobile/tablet; active section label on desktop */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
            <InstituteAvatar
              name={institute.name}
              logoUrl={institute.branding.logo_url}
              size="sm"
              className="size-8 rounded-lg text-[11px]"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight text-foreground">
                {institute.name}
              </p>
              <p className="truncate text-[11px] leading-tight text-muted-foreground">
                {sectionTitle}
              </p>
            </div>
          </div>

          <p className="hidden truncate text-base font-semibold tracking-tight text-foreground lg:block">
            {sectionTitle}
          </p>
        </div>

        {/* Right: Theme switcher (desktop) + Notifications link + Account menu (mobile/tablet) */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div className="hidden lg:block">
            <ThemeModeSwitcher />
          </div>

          <NotificationBellMenu
            instituteId={institute.id}
            timeZone={institute.timezone}
            unreadCount={unreadNotificationCount}
            unreadCountLoading={unreadNotificationCountLoading}
            unreadCountError={unreadNotificationCountError}
          />

          <div className="lg:hidden">
            <AccountMenu
              student={student}
              account={account}
              institute={institute}
              eligibleMemberships={eligibleMemberships}
              isTransitioning={isTransitioning}
              switchingInstituteId={switchingInstituteId}
              isLoggingOut={isLoggingOut}
              onSwitchInstitute={onSwitchInstitute}
              onViewAllInstitutes={onViewAllInstitutes}
              onLogout={onLogout}
            />
          </div>
        </div>
      </div>
    </header>
  )
}
