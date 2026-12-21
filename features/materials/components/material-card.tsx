"use client"

import Link from "next/link"
import {
  ArrowRightIcon,
  CalendarIcon,
  ExternalLinkIcon,
  PaperclipIcon,
  UserRoundIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  MaterialTypeBadge,
  MaterialTypeIconTile,
} from "@/features/materials/components/material-type-badge"
import type { AcademicMaterial } from "@/features/materials/types"
import {
  formatPublishedDate,
  getAttachmentSummaryLabel,
  getExternalUrlHostname,
  isSafeExternalUrl,
} from "@/features/materials/utils"

export function MaterialCard({
  material,
  timeZone,
  compact = false,
}: {
  material: AcademicMaterial
  timeZone: string
  compact?: boolean
}) {
  const publishedLabel = formatPublishedDate(material.published_at, timeZone)
  const attachmentSummary = getAttachmentSummaryLabel(material.attachments)
  const safeExternalUrl = isSafeExternalUrl(material.resource_url)
    ? material.resource_url
    : null
  const externalHost = safeExternalUrl
    ? getExternalUrlHostname(safeExternalUrl)
    : null
  const primaryCourse = material.courses[0] ?? null
  const extraCoursesCount = Math.max(0, material.courses.length - 1)
  const detailHref = `/learn/materials/${encodeURIComponent(material.id)}`

  if (compact) {
    return (
      <Link
        href={detailHref}
        className="group flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-3 transition-colors outline-none hover:border-primary/35 hover:bg-primary-soft/40 focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <MaterialTypeIconTile
          resourceType={material.resource_type}
          size="sm"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
              {material.title}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
            {material.subject ? (
              <span className="truncate font-medium text-foreground/85">
                {material.subject.name}
              </span>
            ) : null}
            {attachmentSummary ? (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <PaperclipIcon className="size-3 shrink-0" aria-hidden="true" />
                {attachmentSummary}
              </span>
            ) : externalHost ? (
              <span className="inline-flex items-center gap-1">
                <ExternalLinkIcon
                  className="size-3 shrink-0"
                  aria-hidden="true"
                />
                {externalHost}
              </span>
            ) : null}
            <span className="tabular-nums">{publishedLabel}</span>
          </div>
        </div>
        <ArrowRightIcon
          className="mt-2 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </Link>
    )
  }

  return (
    <Card className="flex h-full flex-col transition-colors hover:border-primary/35">
      <CardHeader className="pb-2">
        <div className="flex items-start gap-3">
          <MaterialTypeIconTile
            resourceType={material.resource_type}
            size="md"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <MaterialTypeBadge resourceType={material.resource_type} />
              {material.subject ? (
                <Badge
                  variant="secondary"
                  className="max-w-full px-2.5 py-0.5 text-[11px]"
                >
                  <span className="truncate">{material.subject.name}</span>
                </Badge>
              ) : null}
            </div>
            <CardTitle className="line-clamp-2 text-base leading-snug">
              <Link
                href={detailHref}
                className="outline-none hover:text-primary focus-visible:underline"
              >
                {material.title}
              </Link>
            </CardTitle>
            {primaryCourse ? (
              <CardDescription className="truncate text-xs">
                {primaryCourse.name}
                {extraCoursesCount > 0 ? ` +${extraCoursesCount} more` : ""}
              </CardDescription>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {material.description ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {material.description}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
          {attachmentSummary ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 py-1 font-medium text-foreground tabular-nums">
              <PaperclipIcon
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              {attachmentSummary}
            </span>
          ) : null}
          {externalHost ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 py-1 font-medium text-foreground">
              <ExternalLinkIcon
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="truncate">{externalHost}</span>
            </span>
          ) : null}
        </div>
      </CardContent>

      <CardFooter className="flex-wrap items-center justify-between gap-2 bg-surface-subtle/60 px-4 py-2.5 text-xs text-muted-foreground">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <CalendarIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{publishedLabel}</span>
          </span>
          {material.author?.name ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <UserRoundIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{material.author.name}</span>
            </span>
          ) : null}
        </div>

        <Link
          href={detailHref}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>View</span>
          <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        </Link>
      </CardFooter>
    </Card>
  )
}
