"use client"

import { Building2Icon, MailIcon, ShieldCheckIcon } from "lucide-react"

import { StudentAvatar } from "@/components/common/student-avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import type { StudentAccountSummary } from "@/features/auth/types"
import type { StudentInstituteContext } from "@/features/institutes/types"

type ProfileHeaderCardProps = {
  student: StudentInstituteContext["student"]
  institute: StudentInstituteContext["institute"]
  account: StudentAccountSummary | null
  enrollmentCount: number
}

export function ProfileHeaderCard({
  student,
  institute,
  account,
  enrollmentCount,
}: ProfileHeaderCardProps) {
  const fullName = [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ")

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <StudentAvatar
            name={fullName}
            photoUrl={student.photo_url}
            size="md"
            className="size-14 text-base"
          />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {fullName}
              </h1>
              <Badge variant="success">Active</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
              <span className="font-mono font-medium text-foreground tabular-nums">
                {student.student_code}
              </span>
              <span aria-hidden="true" className="text-border">
                •
              </span>
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <Building2Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{institute.name}</span>
              </span>
              {account?.email ? (
                <>
                  <span aria-hidden="true" className="hidden text-border sm:inline">
                    •
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1 truncate">
                    <MailIcon className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{account.email}</span>
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pl-[4.25rem] sm:shrink-0 sm:pl-0">
          <Badge variant="default" className="tabular-nums">
            <ShieldCheckIcon className="size-3" aria-hidden="true" />
            <span>
              {enrollmentCount}{" "}
              {enrollmentCount === 1 ? "Enrollment" : "Enrollments"}
            </span>
          </Badge>
          <Badge variant="secondary">Read-only profile</Badge>
        </div>
      </CardContent>
    </Card>
  )
}
