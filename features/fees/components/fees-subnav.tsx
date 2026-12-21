"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarClockIcon,
  CreditCardIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  RotateCcwIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

const FEES_SUBTABS = [
  {
    id: "overview",
    label: "Overview",
    href: "/fees",
    icon: LayoutDashboardIcon,
    isActive: (pathname: string) =>
      pathname === "/fees" || pathname.startsWith("/fees/agreements/"),
  },
  {
    id: "installments",
    label: "Installments",
    href: "/fees/installments",
    icon: CalendarClockIcon,
    isActive: (pathname: string) =>
      pathname === "/fees/installments" ||
      pathname.startsWith("/fees/installments/"),
  },
  {
    id: "payments",
    label: "Payments",
    href: "/fees/payments",
    icon: CreditCardIcon,
    isActive: (pathname: string) =>
      pathname === "/fees/payments" || pathname.startsWith("/fees/payments/"),
  },
  {
    id: "receipts",
    label: "Receipts",
    href: "/fees/receipts",
    icon: FileTextIcon,
    isActive: (pathname: string) =>
      pathname === "/fees/receipts" || pathname.startsWith("/fees/receipts/"),
  },
  {
    id: "adjustments",
    label: "Adjustments & Refunds",
    href: "/fees/adjustments",
    icon: RotateCcwIcon,
    isActive: (pathname: string) =>
      pathname === "/fees/adjustments" ||
      pathname.startsWith("/fees/adjustments/"),
  },
] as const

export function FeesSubnav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Fees views"
      className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
    >
      <ul className="inline-flex min-w-max items-center gap-1 rounded-xl border border-border bg-surface-subtle p-1">
        {FEES_SUBTABS.map((tab) => {
          const active = tab.isActive(pathname)
          const Icon = tab.icon
          return (
            <li key={tab.id}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                  active
                    ? "bg-card text-primary shadow-xs dark:shadow-none"
                    : "text-muted-foreground hover:bg-card/50 hover:text-foreground"
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
