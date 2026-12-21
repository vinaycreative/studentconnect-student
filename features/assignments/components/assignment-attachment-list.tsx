"use client"

import {
  AlertCircleIcon,
  DownloadIcon,
  EyeIcon,
  Loader2Icon,
  RefreshCwIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { FileCategoryIconTile } from "@/features/materials/components/material-type-badge"
import type { FileActionState } from "@/features/materials/hooks/use-materials-data"
import type {
  AcademicFileDownloadRequest,
  AcademicFileParentType,
  AcademicFileSummary,
} from "@/features/materials/types"
import {
  formatFileSize,
  getFileCategoryMeta,
} from "@/features/materials/utils"

/**
 * Compact reference-aligned attachment rows reusing SP-09 private file access
 * (`useAcademicFileAccess`, `FileCategoryIconTile`, `FilePreviewModal`).
 */
export function AssignmentAttachmentList({
  attachments,
  parentType,
  parentId,
  getFileState,
  onPreview,
  onDownload,
}: {
  attachments: AcademicFileSummary[]
  parentType: AcademicFileParentType
  parentId: string
  getFileState: (request: AcademicFileDownloadRequest) => FileActionState
  onPreview: (file: AcademicFileSummary) => void
  onDownload: (file: AcademicFileSummary) => void
}) {
  return (
    <ul className="space-y-2">
      {attachments.map((file) => {
        const meta = getFileCategoryMeta(file.mime_type, file.file_name)
        const canPreview = meta.previewMode !== "none"
        const sizeLabel =
          file.size_bytes >= 0 ? formatFileSize(file.size_bytes) : null
        const state = getFileState({
          fileId: file.id,
          parentType,
          parentId,
        })

        return (
          <li
            key={file.id}
            className="space-y-2 rounded-xl border border-border bg-surface-subtle/60 px-3 py-2.5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <FileCategoryIconTile
                  mimeType={file.mime_type}
                  fileName={file.file_name}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {file.file_name}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {sizeLabel ? `${meta.label} · ${sizeLabel}` : meta.label}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {canPreview ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={state.isLoading}
                    aria-label={`Preview ${file.file_name}`}
                    title="Preview"
                    onClick={() => onPreview(file)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <EyeIcon className="size-4" aria-hidden="true" />
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={state.isLoading}
                  aria-label={`Download ${file.file_name}`}
                  title="Download"
                  onClick={() => onDownload(file)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {state.isLoading ? (
                    <Loader2Icon
                      className="size-4 animate-spin text-primary"
                      aria-hidden="true"
                    />
                  ) : (
                    <DownloadIcon className="size-4" aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>

            {state.error ? (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-lg border border-error/25 bg-error-soft/50 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2 text-error-soft-foreground">
                  <AlertCircleIcon
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold">
                      {state.error.title}:
                    </strong>{" "}
                    {state.error.message}
                  </span>
                </div>
                {state.error.retryable ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => onDownload(file)}
                    className="shrink-0 bg-card"
                  >
                    <RefreshCwIcon className="size-3" aria-hidden="true" />
                    <span>Retry</span>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
