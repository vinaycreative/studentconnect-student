"use client"

import {
  BookOpenIcon,
  GraduationCapIcon,
  HomeIcon,
  PhoneIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { StudentAccountSummary } from "@/features/auth/types"
import type { StudentInstituteContext } from "@/features/institutes/types"

type PersonalDetailsCardProps = {
  student: StudentInstituteContext["student"]
  account: StudentAccountSummary | null
}

const MISSING_PROFILE_SECTIONS = [
  {
    icon: UserIcon,
    label: "Date of birth & gender",
  },
  {
    icon: PhoneIcon,
    label: "Contact information",
  },
  {
    icon: HomeIcon,
    label: "Address details",
  },
  {
    icon: UsersIcon,
    label: "Guardian information",
  },
  {
    icon: BookOpenIcon,
    label: "Education background",
  },
] as const

export function PersonalDetailsCard({
  student,
  account,
}: PersonalDetailsCardProps) {
  const fullName = [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ")

  const supportedFields: Array<{
    label: string
    value: string
    mono?: boolean
  }> = [
    { label: "Full name", value: fullName },
    { label: "Student code", value: student.student_code, mono: true },
    { label: "Membership status", value: "Active" },
  ]

  if (account?.login_code) {
    supportedFields.push({
      label: "Login code",
      value: account.login_code,
      mono: true,
    })
  }
  if (account?.email) {
    supportedFields.push({
      label: "Account email",
      value: account.email,
    })
  }

  return (
    <Card aria-labelledby="personal-details-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info-soft-foreground"
            aria-hidden="true"
          >
            <GraduationCapIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="personal-details-title">
              Student Information
            </CardTitle>
            <CardDescription className="text-xs">
              Verified read-only profile fields
            </CardDescription>
          </div>
        </div>
        <CardAction>
          <Badge variant="secondary">Partial API</Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {supportedFields.map((field) => (
            <div
              key={field.label}
              className="rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5"
            >
              <dt className="text-[11px] font-medium text-muted-foreground">
                {field.label}
              </dt>
              <dd
                className={
                  field.mono
                    ? "mt-0.5 truncate font-mono text-sm font-semibold text-foreground tabular-nums"
                    : "mt-0.5 truncate text-sm font-semibold text-foreground"
                }
              >
                {field.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="space-y-2 border-t border-border pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Extended Profile Sections
            </p>
            <Badge variant="info" className="px-2 py-0.5 text-[10px]">
              API pending
            </Badge>
          </div>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {MISSING_PROFILE_SECTIONS.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-2 text-xs text-muted-foreground"
              >
                <span className="inline-flex min-w-0 items-center gap-2">
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate font-medium text-foreground">
                    {label}
                  </span>
                </span>
                <span className="shrink-0 text-[11px]">Unavailable</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-muted-foreground">
            Contact your institute administration if any details need to be
            updated. Full personal, guardian, address, and education details
            require the student profile API.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
