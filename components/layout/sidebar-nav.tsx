"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { GraduationCapIcon } from "lucide-react"

import { isNavItemActive, type PortalNavItem } from "@/config/navigation"
import { siteConfig } from "@/config/site"
import { InstituteSwitcherMenu } from "@/components/layout/institute-switcher-menu"
import type {
  StudentInstituteContext,
  StudentInstituteMembership,
} from "@/features/institutes/types"
import { cn } from "@/lib/utils"

type SidebarNavProps = {
  items: PortalNavItem[]
  institute: StudentInstituteContext["institute"]
  eligibleMemberships: StudentInstituteMembership[]
  isTransitioning: boolean
  switchingInstituteId: string | null
  onSwitchInstitute: (instituteId: string) => void
  onViewAllInstitutes: () => void
}

export function SidebarNav({
  items,
  institute,
  eligibleMemberships,
  isTransitioning,
  switchingInstituteId,
  onSwitchInstitute,
  onViewAllInstitutes,
}: SidebarNavProps) {
  const pathname = usePathname()

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card pl-[env(safe-area-inset-left)] lg:flex"
    >
      {/* Institute identity / switcher */}
      <div className="flex h-16 shrink-0 items-center border-b border-border px-3">
        <InstituteSwitcherMenu
          institute={institute}
          eligibleMemberships={eligibleMemberships}
          isTransitioning={isTransitioning}
          switchingInstituteId={switchingInstituteId}
          onSwitchInstitute={onSwitchInstitute}
          onViewAllInstitutes={onViewAllInstitutes}
        />
      </div>

      {/* Primary navigation links */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {items.map((item) => {
            const active = isNavItemActive(pathname, item.href)
            const Icon = item.icon
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    active
                      ? "bg-primary-soft font-semibold text-primary-soft-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn("size-5 shrink-0", active && "text-primary")}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Subtle platform mark footer */}
      <div className="flex shrink-0 items-center gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <span
          className="flex size-5 items-center justify-center rounded-md bg-linear-to-br from-primary to-brand-accent text-primary-foreground"
          aria-hidden="true"
        >
          <GraduationCapIcon className="size-3.5" strokeWidth={2.2} />
        </span>
        <span className="truncate font-medium">{siteConfig.name}</span>
      </div>
    </aside>
  )
}
