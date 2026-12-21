"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRightIcon, FolderOpenIcon } from "lucide-react"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { MaterialCard } from "@/features/materials/components/material-card"
import { useStudentAcademicMaterials } from "@/features/materials/hooks/use-materials-data"
import {
  deduplicateMaterials,
  mapMaterialError,
} from "@/features/materials/utils"

export function CourseMaterialsSection({
  instituteId,
  courseId,
  timeZone,
  enabled = true,
}: {
  instituteId: string | null | undefined
  courseId: string
  timeZone: string
  enabled?: boolean
}) {
  const materialsQuery = useStudentAcademicMaterials(
    instituteId,
    {
      course_id: courseId,
      limit: 6,
      offset: 0,
    },
    Boolean(instituteId) && enabled
  )

  const materials = React.useMemo(
    () => deduplicateMaterials(materialsQuery.data?.materials ?? []),
    [materialsQuery.data?.materials]
  )
  const totalCount = materialsQuery.data?.pagination.total ?? materials.length
  const viewAllHref = `/learn/materials?course=${encodeURIComponent(courseId)}`

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FolderOpenIcon className="size-4 text-primary" aria-hidden="true" />
          <span>
            Academic Materials
            {materialsQuery.isSuccess && totalCount > 0
              ? ` (${totalCount})`
              : ""}
          </span>
        </CardTitle>
        <CardDescription className="text-xs">
          Published study resources, notes, and links for this course
        </CardDescription>
        <CardAction>
          <Link
            href={viewAllHref}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>View all</span>
            <ArrowRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {materialsQuery.isLoading ? (
          <DashboardSectionSkeleton rows={3} />
        ) : materialsQuery.isError ? (
          <DashboardSectionError
            title="Could not load course materials"
            message={mapMaterialError(materialsQuery.error).message}
            retryable={mapMaterialError(materialsQuery.error).retryable}
            onRetry={() => void materialsQuery.refetch()}
            isRetrying={materialsQuery.isFetching}
          />
        ) : materials.length === 0 ? (
          <DashboardSectionEmpty
            icon={FolderOpenIcon}
            tone="primary"
            title="No materials published yet"
            description="Published documents, images, and reference links for this course will appear here."
          />
        ) : (
          <div className="space-y-2">
            {materials.map((material) => (
              <MaterialCard
                key={material.id}
                material={material}
                timeZone={timeZone}
                compact
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
