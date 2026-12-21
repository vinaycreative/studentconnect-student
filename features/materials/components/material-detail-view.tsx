"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  BookOpenIcon,
  Building2Icon,
  CalendarIcon,
  ExternalLinkIcon,
  FileWarningIcon,
  LayersIcon,
  PaperclipIcon,
  UserRoundIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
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
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { LearnSectionTabs } from "@/features/learn/components/learn-section-tabs"
import { resolveSafeTimeZone } from "@/features/learn/utils"
import { AttachmentList } from "@/features/materials/components/attachment-list"
import { FilePreviewModal } from "@/features/materials/components/file-preview-modal"
import {
  MaterialTypeBadge,
  MaterialTypeIconTile,
} from "@/features/materials/components/material-type-badge"
import {
  useAcademicFileAccess,
  useStudentAcademicMaterialDetail,
} from "@/features/materials/hooks/use-materials-data"
import type { AcademicFileSummary } from "@/features/materials/types"
import {
  formatPublishedDate,
  getExternalUrlHostname,
  isSafeExternalUrl,
  mapMaterialError,
} from "@/features/materials/utils"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function MaterialDetailView({ materialId }: { materialId: string }) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const [previewSelection, setPreviewSelection] = React.useState<{
    file: AcademicFileSummary
    instituteId: string
  } | null>(null)

  const previewFile =
    previewSelection && previewSelection.instituteId === activeInstituteId
      ? previewSelection.file
      : null

  const isValidMaterialId = UUID_PATTERN.test(materialId)
  const canQuery =
    Boolean(activeInstituteId) && !isTransitioning && isValidMaterialId
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  const detailQuery = useStudentAcademicMaterialDetail(
    activeInstituteId,
    materialId,
    canQuery
  )

  const fileAccess = useAcademicFileAccess(activeInstituteId)

  const material = detailQuery.data
  const errorMeta = detailQuery.isError
    ? mapMaterialError(detailQuery.error)
    : null

  const safeExternalUrl =
    material && isSafeExternalUrl(material.resource_url)
      ? material.resource_url
      : null
  const hasUnsafeExternalUrl = Boolean(
    material?.resource_url && !safeExternalUrl
  )
  const isFileBackedType =
    material?.resource_type === "document" ||
    material?.resource_type === "image"

  const handleDownload = (file: AcademicFileSummary) => {
    if (!material) {
      return
    }
    void fileAccess.downloadFile(
      {
        fileId: file.id,
        parentType: "material",
        parentId: material.id,
      },
      file.file_name
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title={material?.title ?? "Material Details"}
        subtitle="Academic resource details, publication metadata, attachments, and links"
      />

      <div>
        <Link
          href="/learn/materials"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
          <span>Back to Materials</span>
        </Link>
      </div>

      {!isValidMaterialId ? (
        <DashboardSectionError
          title="Invalid material link"
          message="The requested academic material identifier is not valid."
          retryable={false}
        />
      ) : detailQuery.isLoading ? (
        <Card>
          <CardHeader>
            <div className="h-5 w-1/2 animate-pulse rounded-md bg-muted" />
            <div className="h-3.5 w-1/3 animate-pulse rounded-md bg-muted" />
          </CardHeader>
          <CardContent>
            <DashboardSectionSkeleton rows={4} />
          </CardContent>
        </Card>
      ) : errorMeta || !material ? (
        <DashboardSectionError
          title={errorMeta?.title ?? "Material unavailable"}
          message={
            errorMeta?.message ??
            "This academic material could not be loaded right now."
          }
          retryable={errorMeta?.retryable ?? true}
          onRetry={() => void detailQuery.refetch()}
          isRetrying={detailQuery.isFetching}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
          {/* Primary column */}
          <div className="space-y-4 lg:col-span-8">
            <Card className="bg-linear-to-br from-primary-soft/50 to-card">
              <CardHeader>
                <div className="flex items-start gap-3">
                  <MaterialTypeIconTile
                    resourceType={material.resource_type}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <MaterialTypeBadge
                        resourceType={material.resource_type}
                      />
                      {material.subject ? (
                        <Badge
                          variant="secondary"
                          className="px-2.5 py-0.5 text-[11px]"
                        >
                          {material.subject.name}
                          {material.subject.code
                            ? ` (${material.subject.code})`
                            : ""}
                        </Badge>
                      ) : null}
                    </div>
                    <CardTitle className="text-lg leading-snug sm:text-xl">
                      {material.title}
                    </CardTitle>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <CalendarIcon
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Published{" "}
                          {formatPublishedDate(material.published_at, timeZone)}
                        </span>
                      </span>
                      {material.author?.name ? (
                        <span className="inline-flex items-center gap-1.5">
                          <UserRoundIcon
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>By {material.author.name}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </CardHeader>

              {material.description ? (
                <CardContent>
                  <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-line">
                    {material.description}
                  </p>
                </CardContent>
              ) : null}
            </Card>

            {/* External resource link */}
            {safeExternalUrl ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ExternalLinkIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {material.resource_type === "video_link"
                        ? "External Video Resource"
                        : "External Resource Link"}
                    </span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Opens in a new browser tab outside the Student Portal
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {getExternalUrlHostname(safeExternalUrl) ??
                        "External link"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {safeExternalUrl}
                    </p>
                  </div>
                  <a
                    href={safeExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({
                      variant: "default",
                      size: "sm",
                    })}
                  >
                    <span>
                      {material.resource_type === "video_link"
                        ? "Open video"
                        : "Open link"}
                    </span>
                    <ExternalLinkIcon
                      className="size-3.5"
                      aria-hidden="true"
                    />
                  </a>
                </CardContent>
              </Card>
            ) : hasUnsafeExternalUrl ? (
              <Card>
                <CardContent className="pt-4">
                  <DashboardSectionEmpty
                    icon={FileWarningIcon}
                    title="External link blocked for safety"
                    description="The URL attached to this resource does not use a supported web address (http or https)."
                  />
                </CardContent>
              </Card>
            ) : null}

            {/* Attachments */}
            {material.attachments.length > 0 || isFileBackedType ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <PaperclipIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      Attachments ({material.attachments.length})
                    </span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Private files are served using short-lived authorized links
                    (valid for 60 seconds)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {material.attachments.length === 0 ? (
                    <DashboardSectionEmpty
                      icon={FileWarningIcon}
                      title="Attachment currently unavailable"
                      description="The file linked to this material is missing or no longer available in storage."
                    />
                  ) : (
                    <AttachmentList
                      attachments={material.attachments}
                      parentType="material"
                      parentId={material.id}
                      getFileState={fileAccess.getFileState}
                      onPreview={(file) => {
                        if (activeInstituteId) {
                          setPreviewSelection({
                            file,
                            instituteId: activeInstituteId,
                          })
                        }
                      }}
                      onDownload={handleDownload}
                    />
                  )}
                </CardContent>
              </Card>
            ) : null}
          </div>

          {/* Secondary column: Course & Audience Context */}
          <div className="space-y-4 lg:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BookOpenIcon
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <span>Associated Courses</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {material.courses.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No course association reported.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {material.courses.map((course) => (
                      <li key={course.id}>
                        <Link
                          href={`/learn/courses/${encodeURIComponent(course.id)}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2.5 transition-colors hover:border-primary/35 hover:bg-primary-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {course.name}
                            </p>
                            <p className="truncate font-mono text-[11px] text-muted-foreground">
                              {course.code}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {material.batches.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <LayersIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Batches</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {material.batches.map((batch) => (
                      <li key={batch.id}>
                        <Link
                          href={`/learn/batches/${encodeURIComponent(batch.id)}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2 transition-colors hover:border-primary/35 hover:bg-primary-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="truncate text-sm font-medium text-foreground">
                            {batch.name}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                            {batch.code}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}

            {material.branches.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Building2Icon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Branches</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {material.branches.map((branch) => (
                      <Badge
                        key={branch.id}
                        variant="secondary"
                        className="px-2.5 py-1 text-xs"
                      >
                        {branch.name}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}

      {material && previewFile ? (
        <FilePreviewModal
          key={`${activeInstituteId ?? "none"}:${previewFile.id}`}
          file={previewFile}
          parentType="material"
          parentId={material.id}
          instituteId={activeInstituteId}
          getFreshSignedUrl={fileAccess.getFreshSignedUrl}
          downloadFile={fileAccess.downloadFile}
          invalidateFile={fileAccess.invalidateFile}
          onClose={() => setPreviewSelection(null)}
        />
      ) : null}
    </div>
  )
}
