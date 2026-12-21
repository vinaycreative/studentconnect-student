"use client"

import {
  ExternalLinkIcon,
  FileArchiveIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  ImageIcon,
  PresentationIcon,
  VideoIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { AcademicMaterialResourceType } from "@/features/materials/types"
import {
  type FileCategoryKind,
  getFileCategoryMeta,
  getResourceTypeMeta,
} from "@/features/materials/utils"
import { cn } from "@/lib/utils"

function ResourceTypeIcon({
  resourceType,
  className,
}: {
  resourceType: AcademicMaterialResourceType
  className?: string
}) {
  switch (resourceType) {
    case "document":
      return <FileTextIcon className={className} aria-hidden="true" />
    case "image":
      return <ImageIcon className={className} aria-hidden="true" />
    case "video_link":
      return <VideoIcon className={className} aria-hidden="true" />
    case "external_link":
      return <ExternalLinkIcon className={className} aria-hidden="true" />
  }
}

function FileCategoryIcon({
  kind,
  className,
}: {
  kind: FileCategoryKind
  className?: string
}) {
  switch (kind) {
    case "pdf":
    case "text":
    case "document":
      return <FileTextIcon className={className} aria-hidden="true" />
    case "image":
      return <ImageIcon className={className} aria-hidden="true" />
    case "spreadsheet":
      return <FileSpreadsheetIcon className={className} aria-hidden="true" />
    case "presentation":
      return <PresentationIcon className={className} aria-hidden="true" />
    case "archive":
      return <FileArchiveIcon className={className} aria-hidden="true" />
    case "file":
      return <FileIcon className={className} aria-hidden="true" />
  }
}

export function MaterialTypeBadge({
  resourceType,
  className,
}: {
  resourceType: AcademicMaterialResourceType
  className?: string
}) {
  const meta = getResourceTypeMeta(resourceType)

  return (
    <Badge
      variant={meta.badgeVariant}
      className={cn("px-2.5 py-0.5 text-[11px]", className)}
    >
      <ResourceTypeIcon resourceType={resourceType} className="size-3" />
      <span>{meta.label}</span>
    </Badge>
  )
}

export function MaterialTypeIconTile({
  resourceType,
  size = "md",
  className,
}: {
  resourceType: AcademicMaterialResourceType
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const meta = getResourceTypeMeta(resourceType)
  const sizeClass = {
    sm: "size-9 rounded-xl",
    md: "size-10 rounded-xl",
    lg: "size-11 rounded-2xl",
  }[size]
  const iconClass = {
    sm: "size-4",
    md: "size-5",
    lg: "size-5",
  }[size]

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center",
        sizeClass,
        meta.tileClass,
        className
      )}
      aria-hidden="true"
    >
      <ResourceTypeIcon resourceType={resourceType} className={iconClass} />
    </div>
  )
}

export function FileCategoryIconTile({
  mimeType,
  fileName,
  size = "md",
  className,
}: {
  mimeType: string | null | undefined
  fileName?: string | null
  size?: "sm" | "md"
  className?: string
}) {
  const meta = getFileCategoryMeta(mimeType, fileName)

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl",
        size === "sm" ? "size-9" : "size-10",
        meta.tileClass,
        className
      )}
      aria-hidden="true"
    >
      <FileCategoryIcon
        kind={meta.kind}
        className={size === "sm" ? "size-4" : "size-5"}
      />
    </div>
  )
}
