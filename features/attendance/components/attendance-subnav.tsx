"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BookOpenCheckIcon,
  CalendarDaysIcon,
  ClipboardCheckIcon,
  LayoutDashboardIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

const ATTENDANCE_SUBTABS = [
  {
    id: "overview",
    label: "Overview",
    href: "/learn/attendance",
    icon: LayoutDashboardIcon,
    isActive: (pathname: string) => pathname === "/learn/attendance",
  },
  {
    id: "daily",
    label: "Daily",
    href: "/learn/attendance/daily",
    icon: CalendarDaysIcon,
    isActive: (pathname: string) =>
      pathname === "/learn/attendance/daily" ||
      pathname.startsWith("/learn/attendance/daily/"),
  },
  {
    id: "lectures",
    label: "Lectures",
    href: "/learn/attendance/lectures",
    icon: ClipboardCheckIcon,
    isActive: (pathname: string) =>
      pathname === "/learn/attendance/lectures" ||
      pathname.startsWith("/learn/attendance/lectures/"),
  },
  {
    id: "breakdown",
    label: "Courses & Subjects",
    href: "/learn/attendance/breakdown",
    icon: BookOpenCheckIcon,
    isActive: (pathname: string) =>
      pathname === "/learn/attendance/breakdown" ||
      pathname.startsWith("/learn/attendance/breakdown/"),
  },
] as const

export function AttendanceSubnav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Attendance views"
      className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
    >
      <ul className="inline-flex min-w-max items-center gap-1 rounded-xl border border-border bg-surface-subtle p-1">
        {ATTENDANCE_SUBTABS.map((tab) => {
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
