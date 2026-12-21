"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BookOpenIcon,
  CalendarCheck2Icon,
  CalendarClockIcon,
  CalendarDaysIcon,
  FileCheck2Icon,
  FolderOpenIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

const LEARN_TABS = [
  {
    id: "courses",
    label: "My Courses",
    href: "/learn",
    icon: BookOpenIcon,
    isActive: (pathname: string) =>
      pathname === "/learn" ||
      pathname.startsWith("/learn/courses/") ||
      pathname.startsWith("/learn/batches/"),
  },
  {
    id: "materials",
    label: "Materials",
    href: "/learn/materials",
    icon: FolderOpenIcon,
    isActive: (pathname: string) =>
      pathname === "/learn/materials" ||
      pathname.startsWith("/learn/materials/"),
  },
  {
    id: "assignments",
    label: "Assignments",
    href: "/learn/assignments",
    icon: FileCheck2Icon,
    isActive: (pathname: string) =>
      pathname === "/learn/assignments" ||
      pathname.startsWith("/learn/assignments/"),
  },
  {
    id: "schedule",
    label: "Lecture Schedule",
    href: "/learn/schedule",
    icon: CalendarClockIcon,
    isActive: (pathname: string) =>
      pathname === "/learn/schedule" || pathname.startsWith("/learn/schedule/"),
  },
  {
    id: "timetable",
    label: "Timetable",
    href: "/learn/timetable",
    icon: CalendarDaysIcon,
    isActive: (pathname: string) =>
      pathname === "/learn/timetable" ||
      pathname.startsWith("/learn/timetable/"),
  },
  {
    id: "attendance",
    label: "Attendance",
    href: "/learn/attendance",
    icon: CalendarCheck2Icon,
    isActive: (pathname: string) =>
      pathname === "/learn/attendance" ||
      pathname.startsWith("/learn/attendance/"),
  },
] as const

export function LearnSectionTabs({
  title = "Learn",
  subtitle = "Your enrolled courses, materials, assignments, schedule, timetable, and attendance",
}: {
  title?: string
  subtitle?: string
}) {
  const pathname = usePathname()

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <nav
        aria-label="Learn sections"
        className="-mx-4 overflow-x-auto border-b border-border px-4 sm:mx-0 sm:px-0"
      >
        <ul className="flex min-w-max items-center gap-1 sm:gap-2">
          {LEARN_TABS.map((tab) => {
            const active = tab.isActive(pathname)
            const Icon = tab.icon
            return (
              <li key={tab.id}>
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset",
                    active
                      ? "border-primary font-semibold text-primary"
                      : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
