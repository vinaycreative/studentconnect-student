"use client"

import { usePathname } from "next/navigation"
import { BellIcon } from "lucide-react"

import { getActiveNavItem } from "@/config/navigation"
import { AccountMenu } from "@/components/layout/account-menu"
import type { StudentAccountSummary } from "@/features/auth/types"
import { InstituteAvatar } from "@/features/institutes/components/institute-avatar"
import type {
  StudentInstituteContext,
  StudentInstituteMembership,
} from "@/features/institutes/types"

type AppHeaderProps = {
  institute: StudentInstituteContext["institute"]
  student: StudentInstituteContext["student"]
  account: StudentAccountSummary | null
  eligibleMemberships: StudentInstituteMembership[]
  isTransitioning: boolean
  switchingInstituteId: string | null
  isLoggingOut: boolean
  onSwitchInstitute: (instituteId: string) => void
  onViewAllInstitutes: () => void
  onLogout: () => void
}

export function AppHeader({
  institute,
  student,
  account,
  eligibleMemberships,
  isTransitioning,
  switchingInstituteId,
  isLoggingOut,
  onSwitchInstitute,
  onViewAllInstitutes,
  onLogout,
}: AppHeaderProps) {
  const pathname = usePathname()
  const activeItem = getActiveNavItem(pathname)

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
                {activeItem?.label ?? "Student Portal"}
              </p>
            </div>
          </div>

          <p className="hidden truncate text-base font-semibold tracking-tight text-foreground lg:block">
            {activeItem?.label ?? "Student Portal"}
          </p>
        </div>

        {/* Right: Reserved notifications slot + Account menu */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            disabled
            aria-label="Notifications (coming soon)"
            title="Notifications — coming soon"
            className="inline-flex size-11 shrink-0 cursor-not-allowed items-center justify-center rounded-xl text-muted-foreground/60 outline-none"
          >
            <BellIcon className="size-5" aria-hidden="true" />
          </button>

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
    </header>
  )
}
