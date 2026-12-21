"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { FolderOpenIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { LearnSectionTabs } from "@/features/learn/components/learn-section-tabs"
import {
  useStudentCourseDetail,
  useStudentCourses,
} from "@/features/learn/hooks/use-learn-data"
import {
  getUniqueCourseOptions,
  resolveSafeTimeZone,
} from "@/features/learn/utils"
import { MaterialCard } from "@/features/materials/components/material-card"
import { MaterialFiltersBar } from "@/features/materials/components/material-filters-bar"
import { MaterialPaginationBar } from "@/features/materials/components/material-pagination"
import { useStudentAcademicMaterials } from "@/features/materials/hooks/use-materials-data"
import type {
  AcademicMaterialResourceType,
  MaterialFilterParams,
  MaterialSubjectRef,
} from "@/features/materials/types"
import {
  deduplicateMaterials,
  mapMaterialError,
} from "@/features/materials/utils"

const PAGE_SIZE = 12
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function MaterialsLibraryView() {
  const searchParams = useSearchParams()
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const rawCourseParam = searchParams.get("course") ?? ""
  const initialCourseId = UUID_PATTERN.test(rawCourseParam) ? rawCourseParam : ""
  const rawSubjectParam = searchParams.get("subject") ?? ""
  const initialSubjectId = UUID_PATTERN.test(rawSubjectParam)
    ? rawSubjectParam
    : ""

  return (
    <MaterialsLibraryContent
      key={activeInstituteId ?? "none"}
      activeInstituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      instituteName={institute?.name ?? null}
      timeZone={resolveSafeTimeZone(institute?.timezone)}
      initialCourseId={initialCourseId}
      initialSubjectId={initialSubjectId}
    />
  )
}

function MaterialsLibraryContent({
  activeInstituteId,
  isTransitioning,
  instituteName,
  timeZone,
  initialCourseId,
  initialSubjectId,
}: {
  activeInstituteId: string | null | undefined
  isTransitioning: boolean
  instituteName: string | null
  timeZone: string
  initialCourseId: string
  initialSubjectId: string
}) {
  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [courseId, setCourseId] = React.useState(initialCourseId)
  const [subjectId, setSubjectId] = React.useState(initialSubjectId)
  const [resourceType, setResourceType] = React.useState<
    AcademicMaterialResourceType | ""
  >("")
  const [offset, setOffset] = React.useState(0)
  const [selectedSubjectFallback, setSelectedSubjectFallback] =
    React.useState<MaterialSubjectRef | null>(null)

  // Debounce keyword search so typing does not fire duplicate API calls per keystroke
  React.useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === debouncedSearch) {
      return
    }
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed)
      setOffset(0)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput, debouncedSearch])

  const canQuery = Boolean(activeInstituteId) && !isTransitioning

  const coursesQuery = useStudentCourses(activeInstituteId, canQuery)
  const selectedCourseDetailQuery = useStudentCourseDetail(
    activeInstituteId,
    courseId || null,
    canQuery && Boolean(courseId)
  )

  const filters = React.useMemo<MaterialFilterParams>(
    () => ({
      course_id: courseId || undefined,
      subject_id: subjectId || undefined,
      resource_type: resourceType || undefined,
      search: debouncedSearch || undefined,
      limit: PAGE_SIZE,
      offset,
    }),
    [courseId, subjectId, resourceType, debouncedSearch, offset]
  )

  const materialsQuery = useStudentAcademicMaterials(
    activeInstituteId,
    filters,
    canQuery
  )

  const courseOptions = React.useMemo(
    () => getUniqueCourseOptions(coursesQuery.data ?? []),
    [coursesQuery.data]
  )

  const materials = React.useMemo(
    () => deduplicateMaterials(materialsQuery.data?.materials ?? []),
    [materialsQuery.data?.materials]
  )

  const courseSubjects = selectedCourseDetailQuery.data?.subjects
  const subjectOptions = React.useMemo(() => {
    const map = new Map<string, MaterialSubjectRef>()
    if (courseId && courseSubjects) {
      for (const subject of courseSubjects) {
        map.set(subject.id, subject)
      }
    } else {
      for (const item of materials) {
        if (item.subject) {
          map.set(item.subject.id, item.subject)
        }
      }
    }
    if (
      subjectId &&
      selectedSubjectFallback &&
      selectedSubjectFallback.id === subjectId &&
      !map.has(subjectId)
    ) {
      map.set(subjectId, selectedSubjectFallback)
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [courseId, courseSubjects, materials, subjectId, selectedSubjectFallback])

  const pagination = materialsQuery.data?.pagination
  const errorMeta = materialsQuery.isError
    ? mapMaterialError(materialsQuery.error)
    : null

  const hasActiveFilters = Boolean(
    searchInput.trim() || courseId || subjectId || resourceType
  )

  const handleCourseChange = (nextCourseId: string) => {
    setCourseId(nextCourseId)
    setSubjectId("")
    setSelectedSubjectFallback(null)
    setOffset(0)
  }

  const handleSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId)
    setSelectedSubjectFallback(
      nextSubjectId
        ? (subjectOptions.find((subject) => subject.id === nextSubjectId) ??
            null)
        : null
    )
    setOffset(0)
  }

  const handleTypeChange = (nextType: AcademicMaterialResourceType | "") => {
    setResourceType(nextType)
    setOffset(0)
  }

  const handleClearFilters = () => {
    setSearchInput("")
    setDebouncedSearch("")
    setCourseId("")
    setSubjectId("")
    setSelectedSubjectFallback(null)
    setResourceType("")
    setOffset(0)
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title="Academic Materials"
        subtitle={
          instituteName
            ? `Published study resources, notes, and links from ${instituteName}`
            : "Published study resources, notes, and reference links"
        }
      />

      <MaterialFiltersBar
        search={searchInput}
        onSearchChange={setSearchInput}
        courseId={courseId}
        onCourseChange={handleCourseChange}
        subjectId={subjectId}
        onSubjectChange={handleSubjectChange}
        resourceType={resourceType}
        onResourceTypeChange={handleTypeChange}
        courseOptions={courseOptions}
        subjectOptions={subjectOptions}
        subjectsLoading={
          Boolean(courseId) && selectedCourseDetailQuery.isLoading
        }
        hasActiveFilters={hasActiveFilters}
        onClear={handleClearFilters}
      />

      {materialsQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <Card key={index}>
              <CardContent className="pt-4">
                <DashboardSectionSkeleton rows={2} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void materialsQuery.refetch()}
          isRetrying={materialsQuery.isFetching}
        />
      ) : materials.length === 0 ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionEmpty
              icon={FolderOpenIcon}
              tone="primary"
              title={
                hasActiveFilters
                  ? "No matching materials found"
                  : "No academic materials published yet"
              }
              description={
                hasActiveFilters
                  ? "Try clearing or broadening your search, course, subject, or material type filters."
                  : "Published documents, images, study notes, and links shared with your courses or batches will appear here."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleClearFilters}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {pagination?.total ?? materials.length}{" "}
              {(pagination?.total ?? materials.length) === 1
                ? "material"
                : "materials"}{" "}
              found
            </span>
            <span>Sorted by newest published first</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {materials.map((material) => (
              <MaterialCard
                key={material.id}
                material={material}
                timeZone={timeZone}
              />
            ))}
          </div>

          {pagination ? (
            <MaterialPaginationBar
              pagination={pagination}
              itemCount={materials.length}
              isFetching={materialsQuery.isFetching}
              onPageChange={setOffset}
            />
          ) : null}
        </div>
      )}
    </div>
  )
}
