import type { LucideIcon } from "lucide-react"
import {
  BarChart3Icon,
  BookOpenIcon,
  ClipboardListIcon,
  HomeIcon,
  UserIcon,
} from "lucide-react"

import type { InstituteFeatureKey } from "@/features/institutes/types"

export type PortalNavItem = {
  id: "home" | "learn" | "exams" | "progress" | "profile"
  label: string
  href: string
  icon: LucideIcon
  description: string
  /** Optional backend entitlement key required to show/access this section. */
  requiredEntitlement?: InstituteFeatureKey
}

export const PORTAL_NAV_ITEMS: readonly PortalNavItem[] = [
  {
    id: "home",
    label: "Home",
    href: "/home",
    icon: HomeIcon,
    description: "Student Portal overview",
  },
  {
    id: "learn",
    label: "Learn",
    href: "/learn",
    icon: BookOpenIcon,
    description: "Courses, schedule, attendance, materials, and assignments",
    requiredEntitlement: "academic.enabled",
  },
  {
    id: "exams",
    label: "Exams",
    href: "/exams",
    icon: ClipboardListIcon,
    description: "Examinations, practice tests, and official results",
    requiredEntitlement: "academic.enabled",
  },
  {
    id: "progress",
    label: "Progress",
    href: "/progress",
    icon: BarChart3Icon,
    description: "Academic performance, rankings, and achievements",
    requiredEntitlement: "academic.enabled",
  },
  {
    id: "profile",
    label: "Profile",
    href: "/profile",
    icon: UserIcon,
    description: "Student profile, digital ID card, and account details",
  },
] as const

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function getActiveNavItem(pathname: string): PortalNavItem | null {
  return (
    PORTAL_NAV_ITEMS.find((item) => isNavItemActive(pathname, item.href)) ??
    null
  )
}

export function getVisibleNavItems(
  hasEntitlement: (key: InstituteFeatureKey) => boolean
): PortalNavItem[] {
  return PORTAL_NAV_ITEMS.filter(
    (item) =>
      !item.requiredEntitlement || hasEntitlement(item.requiredEntitlement)
  )
}

export function getEntitlementLabel(featureKey: InstituteFeatureKey): string {
  switch (featureKey) {
    case "student_portal.enabled":
      return "Student Portal"
    case "academic.enabled":
      return "Academics"
    case "fees.enabled":
      return "Fees & Billing"
    case "website.enabled":
      return "Institute Website"
    default:
      return featureKey
  }
}
