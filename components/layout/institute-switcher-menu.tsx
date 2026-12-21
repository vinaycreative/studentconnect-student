"use client"

import * as React from "react"
import { ArrowLeftRightIcon, CheckIcon, ChevronsUpDownIcon, Loader2Icon } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { InstituteAvatar } from "@/features/institutes/components/institute-avatar"
import type {
  StudentInstituteContext,
  StudentInstituteMembership,
} from "@/features/institutes/types"
import { cn } from "@/lib/utils"

type InstituteSwitcherMenuProps = {
  institute: StudentInstituteContext["institute"]
  eligibleMemberships: StudentInstituteMembership[]
  isTransitioning: boolean
  switchingInstituteId: string | null
  onSwitchInstitute: (instituteId: string) => void
  onViewAllInstitutes: () => void
  className?: string
}

export function InstituteSwitcherMenu({
  institute,
  eligibleMemberships,
  isTransitioning,
  switchingInstituteId,
  onSwitchInstitute,
  onViewAllInstitutes,
  className,
}: InstituteSwitcherMenuProps) {
  const canSwitch = eligibleMemberships.length > 1

  if (!canSwitch) {
    return (
      <div className={cn("flex min-w-0 items-center gap-3 px-1", className)}>
        <InstituteAvatar
          name={institute.name}
          logoUrl={institute.branding.logo_url}
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight text-foreground">
            {institute.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Student Portal
          </p>
        </div>
      </div>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={isTransitioning}
        aria-label={`Active institute: ${institute.name}. Switch institute`}
        className={cn(
          "flex min-h-11 w-full min-w-0 items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-65",
          className
        )}
      >
        <InstituteAvatar
          name={institute.name}
          logoUrl={institute.branding.logo_url}
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight text-foreground">
            {institute.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Student Portal
          </p>
        </div>
        {isTransitioning ? (
          <Loader2Icon
            className="size-4 shrink-0 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        ) : (
          <ChevronsUpDownIcon
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        side="bottom"
        sideOffset={6}
        className="w-64"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Switch institute</DropdownMenuLabel>
          {eligibleMemberships.map((membership) => {
            const isCurrent = membership.institute_id === institute.id
            const isPending = switchingInstituteId === membership.institute_id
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
  )
}
