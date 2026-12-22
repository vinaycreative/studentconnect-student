"use client"

import Link from "next/link"
import {
  BarChart3Icon,
  BookOpenIcon,
  ClipboardListIcon,
  UserIcon,
  WalletIcon,
} from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { InstituteFeatureKey } from "@/features/institutes/types"
import { cn } from "@/lib/utils"

type QuickActionItem = {
  href: string
  label: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
  toneClass: string
  requiredEntitlement?: InstituteFeatureKey
}

const QUICK_ACTIONS: readonly QuickActionItem[] = [
  {
    href: "/learn",
    label: "Learn",
    subtitle: "Courses & schedule",
    icon: BookOpenIcon,
    toneClass: "bg-info-soft text-info-soft-foreground",
    requiredEntitlement: "academic.enabled",
  },
  {
    href: "/exams",
    label: "Exams",
    subtitle: "Practice & official",
    icon: ClipboardListIcon,
    toneClass: "bg-purple-soft text-purple-soft-foreground",
    requiredEntitlement: "academic.enabled",
  },
  {
    href: "/progress",
    label: "Progress",
    subtitle: "Performance & ranks",
    icon: BarChart3Icon,
    toneClass: "bg-teal-soft text-teal-soft-foreground",
    requiredEntitlement: "academic.enabled",
  },
  {
    href: "/fees",
    label: "Fees",
    subtitle: "Balances & receipts",
    icon: WalletIcon,
    toneClass: "bg-warning-soft text-warning-soft-foreground",
    requiredEntitlement: "fees.enabled",
  },
  {
    href: "/profile",
    label: "Profile",
    subtitle: "Account & ID card",
    icon: UserIcon,
    toneClass: "bg-primary-soft text-primary",
  },
] as const

export function QuickActionsCard({
  hasEntitlement,
}: {
  hasEntitlement: (key: InstituteFeatureKey) => boolean
}) {
  const actions = QUICK_ACTIONS.filter(
    (item) =>
      !item.requiredEntitlement || hasEntitlement(item.requiredEntitlement)
  )

  return (
    <Card role="region" aria-labelledby="quick-actions-title">
      <CardHeader>
        <CardTitle id="quick-actions-title">Quick Actions</CardTitle>
        <CardDescription className="text-xs">
          Jump to Student Portal sections
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2.5">
          {actions.map(({ href, label, subtitle, icon: Icon, toneClass }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-16 flex-col justify-between gap-2 rounded-xl border border-border bg-surface-subtle p-3 transition-colors outline-none hover:border-primary/30 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg",
                  toneClass
                )}
                aria-hidden="true"
              >
                <Icon className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-foreground">
                  {label}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
