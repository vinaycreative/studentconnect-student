"use client"

import * as React from "react"
import {
  ArrowLeftRightIcon,
  CheckIcon,
  ChevronDownIcon,
  Loader2Icon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
} from "lucide-react"
import { useTheme } from "next-themes"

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
  StudentInstituteContext,
  StudentInstituteMembership,
} from "@/features/institutes/types"

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: MonitorIcon },
] as const

const emptySubscribe = () => () => {}

type AccountMenuProps = {
  student: StudentInstituteContext["student"]
  account: StudentAccountSummary | null
  institute: StudentInstituteContext["institute"]
  eligibleMemberships: StudentInstituteMembership[]
  isTransitioning: boolean
  switchingInstituteId: string | null
  isLoggingOut: boolean
  onSwitchInstitute: (instituteId: string) => void
  onViewAllInstitutes: () => void
  onLogout: () => void
}

export function AccountMenu({
  student,
  account,
  institute,
  eligibleMemberships,
  isTransitioning,
  switchingInstituteId,
  isLoggingOut,
  onSwitchInstitute,
  onViewAllInstitutes,
  onLogout,
}: AccountMenuProps) {
  const { theme, setTheme } = useTheme()
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )

  const studentFullName = [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ")
  const accountIdentifier = account?.email ?? account?.login_code ?? null
  const canSwitch = eligibleMemberships.length > 1

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${studentFullName}`}
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl px-1.5 py-1 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40 sm:px-2"
      >
        <StudentAvatar
          name={studentFullName}
          photoUrl={student.photo_url}
          size="sm"
        />
        <span className="hidden max-w-36 min-w-0 flex-col md:flex">
          <span className="truncate text-sm font-semibold leading-tight text-foreground">
            {studentFullName}
          </span>
          <span className="truncate font-mono text-[11px] leading-tight text-muted-foreground tabular-nums">
            {student.student_code}
          </span>
        </span>
        <ChevronDownIcon
          className="hidden size-4 shrink-0 text-muted-foreground md:block"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        side="bottom"
        sideOffset={8}
        className="w-72"
      >
        {/* Student identity */}
        <div className="flex items-center gap-3 px-2.5 py-2">
          <StudentAvatar
            name={studentFullName}
            photoUrl={student.photo_url}
            size="md"
          />
          <div className="min-w-0 flex-1">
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
        </div>

        <DropdownMenuSeparator />

        {/* Active institute identity */}
        <div className="flex items-center gap-2.5 px-2.5 py-1.5">
          <InstituteAvatar
            name={institute.name}
            logoUrl={institute.branding.logo_url}
            size="sm"
            className="size-7 rounded-lg text-[10px]"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-foreground">
              {institute.name}
            </p>
            <p className="text-[11px] text-muted-foreground">Active institute</p>
          </div>
        </div>

        {/* Institute switcher (only when multiple eligible memberships exist) */}
        {canSwitch ? (
          <>
            <DropdownMenuSeparator />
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
                        className="size-6 rounded-md text-[10px]"
                      />
                      <span className="truncate text-sm">
                        {membership.institute_name ?? "Unnamed Institute"}
                      </span>
                    </span>
                    {isPending ? (
                      <Loader2Icon
                        className="size-3.5 shrink-0 animate-spin text-primary"
                        aria-hidden="true"
                      />
                    ) : isCurrent ? (
                      <CheckIcon
                        className="size-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </DropdownMenuItem>
                )
              })}
              <DropdownMenuItem
                disabled={isTransitioning}
                onClick={onViewAllInstitutes}
              >
                <ArrowLeftRightIcon className="size-4" aria-hidden="true" />
                <span>Manage institutes</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        ) : null}

        <DropdownMenuSeparator />

        {/* Theme preference */}
        <DropdownMenuGroup>
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={mounted ? (theme ?? "system") : "system"}
            onValueChange={(value) => {
              if (value === "light" || value === "dark" || value === "system") {
                setTheme(value)
              }
            }}
          >
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
              <DropdownMenuRadioItem key={value} value={value}>
                <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                <span>{label}</span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {/* Logout */}
        <DropdownMenuItem
          variant="destructive"
          disabled={isLoggingOut}
          onClick={onLogout}
        >
          {isLoggingOut ? (
            <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOutIcon className="size-4" aria-hidden="true" />
          )}
          <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
