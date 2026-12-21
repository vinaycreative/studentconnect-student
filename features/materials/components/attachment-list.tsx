"use client"

import {
  AlertCircleIcon,
  DownloadIcon,
  EyeIcon,
  Loader2Icon,
  RefreshCwIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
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

export function AttachmentList({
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
    <ul className="space-y-2.5">
      {attachments.map((file) => {
        const meta = getFileCategoryMeta(file.mime_type, file.file_name)
        const canPreview = meta.previewMode !== "none"
        const state = getFileState({
          fileId: file.id,
          parentType,
          parentId,
        })

        return (
          <li
            key={file.id}
            className="space-y-2 rounded-xl border border-border bg-surface-subtle p-3"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <FileCategoryIconTile
                  mimeType={file.mime_type}
                  fileName={file.file_name}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {file.file_name}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge
                      variant="outline"
                      className="bg-card px-2 py-0.5 text-[10px]"
                    >
                      {meta.label}
                    </Badge>
                    <span className="tabular-nums">
                      {formatFileSize(file.size_bytes)}
                    </span>
                    {!canPreview ? (
                      <span className="text-[11px]">Download to view</span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                {canPreview ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={state.isLoading}
                    onClick={() => onPreview(file)}
                    className="min-h-10 flex-1 sm:flex-initial"
                  >
                    <EyeIcon className="size-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant={canPreview ? "outline" : "default"}
                  size="sm"
                  disabled={state.isLoading}
                  onClick={() => onDownload(file)}
                  className="min-h-10 flex-1 sm:flex-initial"
                >
                  {state.isLoading ? (
                    <Loader2Icon
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <DownloadIcon className="size-3.5" aria-hidden="true" />
                  )}
                  <span>{state.isLoading ? "Preparing..." : "Download"}</span>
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
