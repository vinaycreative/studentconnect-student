"use client"

import { Building2Icon, ClockIcon, LayersIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type {
  StudentContextEnrollment,
  StudentInstituteContext,
} from "@/features/institutes/types"

type AcademicInfoCardProps = {
  institute: StudentInstituteContext["institute"]
  enrollments: StudentContextEnrollment[]
  branches?: Array<{ id: string; code: string; name: string; status: string }>
}

export function AcademicInfoCard({
  institute,
  enrollments,
  branches = [],
}: AcademicInfoCardProps) {
  const uniqueBranches = new Map<string, { name: string; code: string }>()
  for (const branch of branches) {
    uniqueBranches.set(branch.id, {
      name: branch.name,
      code: branch.code,
    })
  }
  for (const enrollment of enrollments) {
    if (enrollment.branch) {
      uniqueBranches.set(enrollment.branch.id, {
        name: enrollment.branch.name,
        code: enrollment.branch.code,
      })
    }
  }

  return (
    <Card aria-labelledby="academic-info-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal-soft-foreground"
            aria-hidden="true"
          >
            <LayersIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="academic-info-title">
              Academic Information
            </CardTitle>
            <CardDescription className="text-xs">
              Institute, branches, courses, and assigned batches
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Institute & Branch Summary */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              Institute
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm font-semibold text-foreground">
              <Building2Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">{institute.name}</span>
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              Timezone &amp; Branch{uniqueBranches.size > 1 ? "es" : ""}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium text-foreground">
              <ClockIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate font-mono">{institute.timezone}</span>
            </p>
            {uniqueBranches.size > 0 ? (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {[...uniqueBranches.values()]
                  .map((branch) => branch.name)
                  .join(", ")}
              </p>
            ) : null}
          </div>
        </div>

        {/* Enrollments (supports multiple courses without duplicating student profile) */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Course Enrollments ({enrollments.length})
          </p>

          {enrollments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-4 text-xs text-muted-foreground">
              No active or on-hold course enrollments are currently linked to
              your profile at {institute.name}.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {enrollments.map((enrollment) => {
                const isActive = enrollment.status === "active"
                return (
                  <div
                    key={enrollment.enrollment_id}
                    className="flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-surface-subtle p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {enrollment.course?.name ?? "Enrolled Course"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[
                            enrollment.course?.code,
                            enrollment.branch?.name,
                            enrollment.enrollment_code,
                          ]
                            .filter(Boolean)
                            .join(" • ") || "Enrollment record"}
                        </p>
                      </div>
                      <Badge
                        variant={isActive ? "success" : "warning"}
                        className="shrink-0 px-2 py-0.5 text-[11px] capitalize"
                      >
                        {enrollment.status.replace(/_/g, " ")}
                      </Badge>
                    </div>

                    {enrollment.batches.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {enrollment.batches.map((assignment) => (
                          <Badge
                            key={assignment.assignment_id}
                            variant="info"
                            className="px-2 py-0.5 text-[11px]"
                          >
                            <span>
                              {assignment.batch?.name ?? "Assigned Batch"}
                            </span>
                            {assignment.roll_number ? (
                              <span className="font-mono opacity-80 tabular-nums">
                                ({assignment.roll_number})
                              </span>
                            ) : null}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        No active batch assigned
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
