import { normalizeHttpError } from "@/lib/http"
import {
  formatInstituteDate,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import type {
  AcademicFileSummary,
  AcademicMaterial,
  AcademicMaterialResourceType,
  CachedSignedFileUrl,
} from "@/features/materials/types"

export { formatInstituteDate, resolveSafeTimeZone }

export const SIGNED_URL_SAFETY_BUFFER_MS = 5_000
export const MAX_TEXT_PREVIEW_BYTES = 256 * 1024 // 256 KiB preview cap

export const RESOURCE_TYPE_OPTIONS: ReadonlyArray<{
  value: AcademicMaterialResourceType
  label: string
}> = [
  { value: "document", label: "Documents" },
  { value: "image", label: "Images" },
  { value: "external_link", label: "External Links" },
  { value: "video_link", label: "Video Links" },
] as const

export type ResourceTypeMeta = {
  label: string
  shortLabel: string
  badgeVariant: "default" | "info" | "warning" | "secondary" | "success"
  tileClass: string
}

export function getResourceTypeMeta(
  resourceType: AcademicMaterialResourceType
): ResourceTypeMeta {
  switch (resourceType) {
    case "document":
      return {
        label: "Document",
        shortLabel: "Doc",
        badgeVariant: "info",
        tileClass: "bg-info-soft text-info-soft-foreground",
      }
    case "image":
      return {
        label: "Image",
        shortLabel: "Image",
        badgeVariant: "success",
        tileClass: "bg-teal-soft text-teal-soft-foreground",
      }
    case "video_link":
      return {
        label: "Video Link",
        shortLabel: "Video",
        badgeVariant: "default",
        tileClass: "bg-purple-soft text-purple-soft-foreground",
      }
    case "external_link":
      return {
        label: "External Link",
        shortLabel: "Link",
        badgeVariant: "warning",
        tileClass: "bg-warning-soft text-warning-soft-foreground",
      }
  }
}

export type FilePreviewMode = "pdf" | "image" | "text" | "none"

export type FileCategoryKind =
  | "pdf"
  | "image"
  | "text"
  | "spreadsheet"
  | "presentation"
  | "document"
  | "archive"
  | "file"

export type FileCategoryMeta = {
  kind: FileCategoryKind
  label: string
  tileClass: string
  previewMode: FilePreviewMode
}

export function getFileCategoryMeta(
  mimeType: string | null | undefined,
  fileName?: string | null
): FileCategoryMeta {
  const mime = (mimeType ?? "").trim().toLowerCase()
  const ext = (fileName ?? "").trim().toLowerCase().split(".").pop() ?? ""

  if (mime === "application/pdf" || ext === "pdf") {
    return {
      kind: "pdf",
      label: "PDF",
      tileClass: "bg-error-soft text-error-soft-foreground",
      previewMode: "pdf",
    }
  }

  if (
    mime === "image/png" ||
    mime === "image/jpeg" ||
    mime === "image/webp" ||
    mime.startsWith("image/")
  ) {
    const label =
      mime === "image/png"
        ? "PNG"
        : mime === "image/jpeg"
          ? "JPEG"
          : mime === "image/webp"
            ? "WebP"
            : "Image"
    return {
      kind: "image",
      label,
      tileClass: "bg-teal-soft text-teal-soft-foreground",
      previewMode: "image",
    }
  }

  if (mime === "text/plain" || mime === "text/csv") {
    return {
      kind: "text",
      label: mime === "text/csv" ? "CSV" : "Notes",
      tileClass: "bg-primary-soft text-primary",
      previewMode: "text",
    }
  }

  if (
    mime === "application/vnd.ms-powerpoint" ||
    mime ===
      "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
    ext === "ppt" ||
    ext === "pptx"
  ) {
    return {
      kind: "presentation",
      label: ext === "ppt" ? "PPT" : "PPTX",
      tileClass: "bg-warning-soft text-warning-soft-foreground",
      previewMode: "none",
    }
  }

  if (
    mime === "application/vnd.ms-excel" ||
    mime ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    ext === "xls" ||
    ext === "xlsx"
  ) {
    return {
      kind: "spreadsheet",
      label: ext === "xls" ? "XLS" : "XLSX",
      tileClass: "bg-success-soft text-success-soft-foreground",
      previewMode: "none",
    }
  }

  if (
    mime === "application/msword" ||
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    ext === "doc" ||
    ext === "docx"
  ) {
    return {
      kind: "document",
      label: ext === "doc" ? "DOC" : "DOCX",
      tileClass: "bg-info-soft text-info-soft-foreground",
      previewMode: "none",
    }
  }

  if (mime === "application/zip" || ext === "zip") {
    return {
      kind: "archive",
      label: "ZIP",
      tileClass: "bg-purple-soft text-purple-soft-foreground",
      previewMode: "none",
    }
  }

  return {
    kind: "file",
    label: ext && ext.length <= 5 ? ext.toUpperCase() : "File",
    tileClass: "bg-muted text-muted-foreground",
    previewMode: "none",
  }
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) {
    return "Size unknown"
  }
  if (bytes < 1024) {
    return `${bytes} B`
  }
  const kb = bytes / 1024
  if (kb < 1024) {
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`
  }
  const mb = kb / 1024
  return `${mb < 10 ? mb.toFixed(2) : mb.toFixed(1)} MB`
}

export function isSafeExternalUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false
  }
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" || parsed.protocol === "http:"
  } catch {
    return false
  }
}

export function getExternalUrlHostname(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./i, "")
  } catch {
    return null
  }
}

/**
 * Deduplicates materials defensively by UUID while preserving backend order.
 */
export function deduplicateMaterials(
  materials: AcademicMaterial[]
): AcademicMaterial[] {
  const seen = new Set<string>()
  const unique: AcademicMaterial[] = []
  for (const material of materials) {
    if (!seen.has(material.id)) {
      seen.add(material.id)
      unique.push(material)
    }
  }
  return unique
}

export function buildFileAccessKey(
  fileId: string,
  parentType: string,
  parentId: string
): string {
  return `${parentType}:${parentId}:${fileId}`
}

export function isSignedUrlFresh(
  cached: CachedSignedFileUrl | undefined | null,
  nowMs: number = Date.now(),
  bufferMs: number = SIGNED_URL_SAFETY_BUFFER_MS
): boolean {
  if (!cached) {
    return false
  }
  return cached.expiresAtMs - bufferMs > nowMs
}

export function formatRemainingSeconds(
  expiresAtMs: number,
  nowMs: number = Date.now()
): number {
  return Math.max(0, Math.ceil((expiresAtMs - nowMs) / 1000))
}

export function formatPublishedDate(
  isoTimestamp: string | null | undefined,
  timeZone: string
): string {
  return (
    formatInstituteDate(isoTimestamp, timeZone, { includeYear: true }) ??
    "Date unavailable"
  )
}

export function getAttachmentSummaryLabel(
  attachments: AcademicFileSummary[]
): string | null {
  if (attachments.length === 0) {
    return null
  }
  if (attachments.length === 1) {
    const file = attachments[0]!
    const meta = getFileCategoryMeta(file.mime_type, file.file_name)
    return `${meta.label} · ${formatFileSize(file.size_bytes)}`
  }
  const totalBytes = attachments.reduce((sum, file) => sum + file.size_bytes, 0)
  return `${attachments.length} files · ${formatFileSize(totalBytes)}`
}

export function triggerAuthorizedFileDownload(
  signedUrl: string,
  fileName: string
): void {
  const link = document.createElement("a")
  link.href = signedUrl
  link.download = fileName
  link.rel = "noopener noreferrer"
  link.style.display = "none"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function mapMaterialError(error: unknown): {
  title: string
  message: string
  retryable: boolean
  notFound?: boolean
  forbidden?: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.status === 404) {
    return {
      title: "Material unavailable",
      message:
        "This academic material could not be found. It may be unpublished, archived, or outside your current course and batch access.",
      retryable: false,
      notFound: true,
    }
  }

  if (normalized.status === 403) {
    return {
      title: "Academic access unavailable",
      message:
        "You do not currently have access to academic materials for the selected institute.",
      retryable: false,
      forbidden: true,
    }
  }

  if (normalized.status === 400 && normalized.code === "VALIDATION_ERROR") {
    return {
      title: "Invalid filter",
      message:
        "One or more filter values were invalid. Please reset your filters and try again.",
      retryable: false,
    }
  }

  switch (normalized.code) {
    case "RATE_LIMIT_EXCEEDED":
      return {
        title: "Too many requests",
        message: "Please wait a moment before refreshing academic materials.",
        retryable: true,
      }
    default:
      return {
        title: "Unable to load materials",
        message:
          "Something went wrong while fetching academic materials. Please try again.",
        retryable: true,
      }
  }
}

export function mapFileAccessError(error: unknown): {
  title: string
  message: string
  retryable: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.status === 404) {
    return {
      title: "File unavailable",
      message:
        "This file is no longer available or you are not authorized to access it.",
      retryable: false,
    }
  }

  if (normalized.status === 403) {
    return {
      title: "Access restricted",
      message:
        "Your current institute profile or entitlement does not permit downloading this file.",
      retryable: false,
    }
  }

  if (normalized.code === "RATE_LIMIT_EXCEEDED") {
    return {
      title: "Too many file requests",
      message: "Please wait a few seconds before trying to open this file again.",
      retryable: true,
    }
  }

  return {
    title: "File access failed",
    message:
      "Could not generate an authorized link for this file. Please try again.",
    retryable: true,
  }
}
