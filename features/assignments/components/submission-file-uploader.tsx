"use client"

import * as React from "react"
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  Loader2Icon,
  RefreshCwIcon,
  Trash2Icon,
  UploadCloudIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { FileCategoryIconTile } from "@/features/materials/components/material-type-badge"
import { formatFileSize } from "@/features/materials/utils"
import type { UploadedAssignmentFile } from "@/features/assignments/types"
import {
  FILE_INPUT_ACCEPT_ATTR,
  MAX_ASSIGNMENT_ATTACHMENTS,
  SUPPORTED_FORMATS_LABEL,
} from "@/features/assignments/utils"
import { cn } from "@/lib/utils"

type SubmissionFileUploaderProps = {
  items: UploadedAssignmentFile[]
  disabled?: boolean
  validationError: string | null
  onFilesSelected: (files: FileList | File[]) => void
  onRetryFile: (localId: string) => void
  onRemoveFile: (localId: string) => void
}

export function SubmissionFileUploader({
  items,
  disabled = false,
  validationError,
  onFilesSelected,
  onRetryFile,
  onRemoveFile,
}: SubmissionFileUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = React.useState(false)

  const remainingSlots = Math.max(0, MAX_ASSIGNMENT_ATTACHMENTS - items.length)
  const canAddMore = !disabled && remainingSlots > 0

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (!canAddMore) {
      return
    }
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      onFilesSelected(event.dataTransfer.files)
    }
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">
          Upload Files
          <span className="ml-2 text-xs font-normal text-muted-foreground tabular-nums">
            ({items.length}/{MAX_ASSIGNMENT_ATTACHMENTS})
          </span>
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          You can upload up to {MAX_ASSIGNMENT_ATTACHMENTS} files. Supported
          formats: {SUPPORTED_FORMATS_LABEL}. Max size: 20 MiB per file.
        </p>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(event) => {
          event.preventDefault()
          if (canAddMore) {
            setIsDragging(true)
          }
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => {
          if (canAddMore) {
            inputRef.current?.click()
          }
        }}
        role="button"
        tabIndex={canAddMore ? 0 : -1}
        aria-disabled={!canAddMore}
        aria-label="Select or drop files to upload"
        onKeyDown={(event) => {
          if (canAddMore && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        className={cn(
          "flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          canAddMore
            ? isDragging
              ? "cursor-pointer border-primary bg-primary-soft/60"
              : "cursor-pointer border-border bg-surface-subtle hover:border-primary/45 hover:bg-primary-soft/30"
            : "cursor-not-allowed border-border/60 bg-muted/40 opacity-60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={FILE_INPUT_ACCEPT_ATTR}
          disabled={!canAddMore}
          className="sr-only"
          onChange={(event) => {
            if (event.target.files && event.target.files.length > 0) {
              onFilesSelected(event.target.files)
            }
            event.target.value = ""
          }}
        />
        <div
          className="flex size-11 items-center justify-center rounded-2xl bg-card text-primary shadow-xs dark:shadow-none"
          aria-hidden="true"
        >
          <UploadCloudIcon className="size-5" />
        </div>
        <p className="text-sm text-muted-foreground">
          {remainingSlots === 0 ? (
            "Maximum number of files reached."
          ) : (
            <>
              Drag and drop files here, or{" "}
              <span className="font-semibold text-primary">
                click to browse
              </span>
            </>
          )}
        </p>
        <p className="text-[11px] text-muted-foreground">
          Files are stored privately and authorized per student submission.
        </p>
      </div>

      {validationError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-soft/50 px-3 py-2 text-xs text-error-soft-foreground"
        >
          <AlertCircleIcon
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>{validationError}</span>
        </div>
      ) : null}

      {/* Selected / Uploading / Uploaded / Failed files list */}
      {items.length > 0 ? (
        <ul className="space-y-2" aria-label="Selected submission files">
          {items.map((item) => (
            <li
              key={item.localId}
              className={cn(
                "space-y-2 rounded-xl border p-3",
                item.status === "error"
                  ? "border-error/35 bg-error-soft/35"
                  : item.status === "uploaded"
                    ? "border-success/25 bg-card"
                    : "border-border bg-card"
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <FileCategoryIconTile
                    mimeType={item.mimeType}
                    fileName={item.name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.name}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatFileSize(item.sizeBytes)}
                      {item.status === "uploading"
                        ? ` · Uploading ${item.progress}%`
                        : item.status === "uploaded"
                          ? " · Ready to submit"
                          : " · Upload failed"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {item.status === "uploading" ? (
                    <Loader2Icon
                      className="size-4 animate-spin text-primary"
                      aria-label="Uploading"
                    />
                  ) : item.status === "uploaded" ? (
                    <CheckCircle2Icon
                      className="size-4 text-success"
                      aria-label="Uploaded"
                    />
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={disabled}
                      onClick={() => onRetryFile(item.localId)}
                    >
                      <RefreshCwIcon className="size-3" aria-hidden="true" />
                      <span>Retry</span>
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={disabled}
                    aria-label={`Remove ${item.name}`}
                    onClick={() => onRemoveFile(item.localId)}
                    className="text-muted-foreground hover:text-error"
                  >
                    <Trash2Icon className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              {item.status === "uploading" ? (
                <Progress value={item.progress} className="h-1.5" />
              ) : null}

              {item.status === "error" && item.errorMessage ? (
                <p className="flex items-start gap-1.5 text-xs text-error-soft-foreground">
                  <AlertCircleIcon
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{item.errorMessage}</span>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
