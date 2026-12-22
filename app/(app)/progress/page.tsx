import type { Metadata } from "next"
import Link from "next/link"
import {
  BarChart3Icon,
  ChevronRightIcon,
  GiftIcon,
  TrophyIcon,
} from "lucide-react"

import { EntitlementGate } from "@/components/layout"

export const instant = false

export const metadata: Metadata = {
  title: "Progress — StudentConnect Student Portal",
}

const PROGRESS_LINKS = [
  {
    href: "/exams/results",
    title: "Examination Results",
    description: "Review your published offline and competitive exam scores",
    icon: BarChart3Icon,
    iconClass: "bg-info-soft text-info-soft-foreground",
  },
  {
    href: "/progress/rankings",
    title: "Rankings",
    description: "View examination rankings and leaderboards",
    icon: TrophyIcon,
    iconClass: "bg-primary-soft text-primary",
  },
  {
    href: "/progress/rewards",
    title: "Rewards & Achievements",
    description: "Your rewards, achievements and showcase consent",
    icon: GiftIcon,
    iconClass: "bg-purple-soft text-purple-soft-foreground",
  },
] as const

export default function ProgressPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Progress"
    >
      <div className="space-y-4 sm:space-y-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Progress
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Track your examination rankings, earned rewards, and achievements.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PROGRESS_LINKS.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all hover:border-primary/35 hover:shadow-xs dark:shadow-none"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div
                    className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${item.iconClass}`}
                    aria-hidden="true"
                  >
                    <Icon className="size-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-bold text-foreground transition-colors group-hover:text-primary">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
                <ChevronRightIcon
                  className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            )
          })}
        </div>
      </div>
    </EntitlementGate>
  )
}
