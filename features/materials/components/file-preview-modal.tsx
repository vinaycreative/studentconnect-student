"use client"

import * as React from "react"
import {
  AlertCircleIcon,
  ClockIcon,
  DownloadIcon,
  ExternalLinkIcon,
  Loader2Icon,
  RefreshCwIcon,
  XIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileCategoryIconTile } from "@/features/materials/components/material-type-badge"
import type {
  AcademicFileDownloadRequest,
  AcademicFileSummary,
  CachedSignedFileUrl,
} from "@/features/materials/types"
import {
  formatFileSize,
  formatRemainingSeconds,
  getFileCategoryMeta,
  MAX_TEXT_PREVIEW_BYTES,
} from "@/features/materials/utils"

type FilePreviewModalProps = {
  file: AcademicFileSummary | null
  parentType: AcademicFileDownloadRequest["parentType"]
  parentId: string
  instituteId: string | null | undefined
  getFreshSignedUrl: (
    request: AcademicFileDownloadRequest,
    options?: { forceRefresh?: boolean }
  ) => Promise<CachedSignedFileUrl | null>
  downloadFile: (
    request: AcademicFileDownloadRequest,
    fileName: string,
    options?: { forceRefresh?: boolean }
  ) => Promise<boolean>
  invalidateFile: (request: AcademicFileDownloadRequest) => void
  onClose: () => void
}

type PreviewPayload =
  | { kind: "loading" }
  | { kind: "image"; url: string }
  | { kind: "pdf"; blobUrl: string }
  | { kind: "text"; content: string; truncated: boolean }
  | { kind: "unsupported" }
  | { kind: "fallback"; reason: string }
  | { kind: "error"; title: string; message: string; retryable: boolean }

export function FilePreviewModal(props: FilePreviewModalProps) {
  if (!props.file || !props.instituteId) {
    return null
  }

  return (
    <FilePreviewDialog
      key={`${props.instituteId}:${props.file.id}`}
      {...props}
      file={props.file}
      instituteId={props.instituteId}
    />
  )
}

function FilePreviewDialog({
  file,
  parentType,
  parentId,
  instituteId,
  getFreshSignedUrl,
  downloadFile,
  invalidateFile,
  onClose,
}: Omit<FilePreviewModalProps, "file" | "instituteId"> & {
  file: AcademicFileSummary
  instituteId: string
}) {
  const closeButtonRef = React.useRef<HTMLButtonElement>(null)
  const activeBlobUrlRef = React.useRef<string | null>(null)
  const fetchAbortRef = React.useRef<AbortController | null>(null)

  const [signedEntry, setSignedEntry] =
    React.useState<CachedSignedFileUrl | null>(null)
  const [payload, setPayload] = React.useState<PreviewPayload>({
    kind: "loading",
  })
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now())
  const [isDownloading, setIsDownloading] = React.useState(false)
  const [refreshTick, setRefreshTick] = React.useState(0)

  const revokeActiveBlob = React.useCallback(() => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current)
      activeBlobUrlRef.current = null
    }
  }, [])

  // Keyboard / focus management
  React.useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [onClose])

  // Load authorized preview whenever refresh trigger fires
  React.useEffect(() => {
    const meta = getFileCategoryMeta(file.mime_type, file.file_name)
    const request: AcademicFileDownloadRequest = {
      fileId: file.id,
      parentType,
      parentId,
    }

    let cancelled = false
    fetchAbortRef.current?.abort()
    revokeActiveBlob()
    const controller = new AbortController()
    fetchAbortRef.current = controller

    const loadPreview = async () => {
      const signed = await getFreshSignedUrl(request, {
        forceRefresh: refreshTick > 0,
      })

      if (cancelled || controller.signal.aborted) {
        return
      }

      if (!signed) {
        setPayload({
          kind: "error",
          title: "Preview unavailable",
          message:
            "We could not authorize access to this file. It may be unavailable, missing, or outside your current institute access.",
          retryable: true,
        })
        return
      }

      setSignedEntry(signed)
      setNowMs(Date.now())

      if (meta.previewMode === "image") {
        setPayload({ kind: "image", url: signed.url })
        return
      }

      if (meta.previewMode === "none") {
        setPayload({ kind: "unsupported" })
        return
      }

      // PDF and text/CSV: fetch through the short-lived signed URL into an
      // ephemeral in-memory blob/string so `Content-Disposition: attachment`
      // does not force-download instead of previewing inline.
      try {
        const response = await fetch(signed.url, {
          method: "GET",
          signal: controller.signal,
          cache: "no-store",
        })

        if (cancelled || controller.signal.aborted) {
          return
        }

        if (!response.ok) {
          invalidateFile(request)
          setPayload({
            kind: "error",
            title:
              response.status === 400 || response.status === 403
                ? "Link expired or unauthorized"
                : "File could not be loaded",
            message:
              response.status === 400 || response.status === 403
                ? "The temporary access link expired. Refresh to request a new authorized link."
                : "The file could not be retrieved right now. Please try downloading or refreshing.",
            retryable: true,
          })
          return
        }

        if (meta.previewMode === "pdf") {
          const rawBlob = await response.blob()
          if (cancelled || controller.signal.aborted) {
            return
          }
          const pdfBlob =
            rawBlob.type === "application/pdf"
              ? rawBlob
              : new Blob([rawBlob], { type: "application/pdf" })
          const blobUrl = URL.createObjectURL(pdfBlob)
          activeBlobUrlRef.current = blobUrl
          setPayload({ kind: "pdf", blobUrl })
          return
        }

        if (meta.previewMode === "text") {
          const arrayBuffer = await response.arrayBuffer()
          if (cancelled || controller.signal.aborted) {
            return
          }
          const truncated = arrayBuffer.byteLength > MAX_TEXT_PREVIEW_BYTES
          const slice = truncated
            ? arrayBuffer.slice(0, MAX_TEXT_PREVIEW_BYTES)
            : arrayBuffer
          const content = new TextDecoder("utf-8", { fatal: false }).decode(
            slice
          )
          setPayload({ kind: "text", content, truncated })
        }
      } catch (err) {
        if (
          cancelled ||
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return
        }
        setPayload({
          kind: "fallback",
          reason:
            "Inline preview is blocked by your browser or storage policy for this file. Use Download to view it securely.",
        })
      }
    }

    void loadPreview()

    return () => {
      cancelled = true
      controller.abort()
      revokeActiveBlob()
    }
  }, [
    file,
    instituteId,
    parentId,
    parentType,
    refreshTick,
    getFreshSignedUrl,
    invalidateFile,
    revokeActiveBlob,
  ])

  // Live countdown ticker for signed URL expiry
  React.useEffect(() => {
    if (!signedEntry) {
      return
    }
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [signedEntry])

  const meta = getFileCategoryMeta(file.mime_type, file.file_name)
  const remainingSeconds = signedEntry
    ? formatRemainingSeconds(signedEntry.expiresAtMs, nowMs)
    : 0
  const isExpired = signedEntry !== null && remainingSeconds <= 0
  const isExpiringSoon =
    signedEntry !== null && remainingSeconds > 0 && remainingSeconds <= 15

  const handleRefresh = () => {
    invalidateFile({ fileId: file.id, parentType, parentId })
    setSignedEntry(null)
    setPayload({ kind: "loading" })
    setRefreshTick((prev) => prev + 1)
  }

  const handleDownload = async () => {
    setIsDownloading(true)
    try {
      await downloadFile(
        { fileId: file.id, parentType, parentId },
        file.file_name,
        { forceRefresh: isExpired }
      )
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="file-preview-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-lg sm:h-[88dvh] sm:max-w-4xl sm:rounded-2xl dark:shadow-none">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <FileCategoryIconTile
              mimeType={file.mime_type}
              fileName={file.file_name}
              size="sm"
            />
            <div className="min-w-0">
              <h2
                id="file-preview-title"
                className="truncate text-sm font-semibold text-foreground sm:text-base"
              >
                {file.file_name}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge
                  variant="outline"
                  className="bg-surface-subtle px-2 py-0.5 text-[10px]"
                >
                  {meta.label}
                </Badge>
                <span className="tabular-nums">
                  {formatFileSize(file.size_bytes)}
                </span>
                {signedEntry ? (
                  <Badge
                    variant={
                      isExpired
                        ? "error"
                        : isExpiringSoon
                          ? "warning"
                          : "secondary"
                    }
                    className="px-2 py-0.5 text-[10px] tabular-nums"
                  >
                    <ClockIcon className="size-3" aria-hidden="true" />
                    {isExpired
                      ? "Link expired"
                      : `Link valid ${remainingSeconds}s`}
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>

          <Button
            ref={closeButtonRef}
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close file preview"
            className="shrink-0"
          >
            <XIcon className="size-4" aria-hidden="true" />
          </Button>
        </div>

        {/* Preview body */}
        <div className="relative flex flex-1 flex-col overflow-auto bg-surface-subtle p-3 sm:p-4">
          {payload.kind === "loading" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-sm text-muted-foreground">
              <Loader2Icon
                className="size-6 animate-spin text-primary"
                aria-hidden="true"
              />
              <span>Preparing authorized preview...</span>
            </div>
          ) : payload.kind === "image" ? (
            <div className="flex flex-1 items-center justify-center overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={payload.url}
                alt={file.file_name}
                className="max-h-full max-w-full rounded-xl border border-border bg-card object-contain"
                onError={() => {
                  invalidateFile({ fileId: file.id, parentType, parentId })
                  setPayload({
                    kind: "error",
                    title: "Image preview failed",
                    message:
                      "The temporary access link may have expired or the image could not be loaded. Refresh to request a new link.",
                    retryable: true,
                  })
                }}
              />
            </div>
          ) : payload.kind === "pdf" ? (
            <iframe
              src={payload.blobUrl}
              title={`PDF preview of ${file.file_name}`}
              className="h-full min-h-[420px] w-full flex-1 rounded-xl border border-border bg-card"
            />
          ) : payload.kind === "text" ? (
            <div className="flex flex-1 flex-col gap-2 overflow-hidden">
              {payload.truncated ? (
                <div className="rounded-lg border border-warning/30 bg-warning-soft/50 px-3 py-2 text-xs text-warning-soft-foreground">
                  Showing the first 256 KB of this file. Download to view the
                  complete contents.
                </div>
              ) : null}
              <pre className="flex-1 overflow-auto rounded-xl border border-border bg-card p-4 font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words">
                {payload.content}
              </pre>
            </div>
          ) : payload.kind === "unsupported" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
              <FileCategoryIconTile
                mimeType={file.mime_type}
                fileName={file.file_name}
                size="md"
              />
              <div className="max-w-sm space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Inline preview is not available for {meta.label} files
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Download this file to open it in your preferred document or
                  presentation viewer.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => void handleDownload()}
                disabled={isDownloading}
              >
                {isDownloading ? (
                  <Loader2Icon
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <DownloadIcon className="size-3.5" aria-hidden="true" />
                )}
                <span>Download file</span>
              </Button>
            </div>
          ) : payload.kind === "fallback" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-info-soft text-info-soft-foreground">
                <ExternalLinkIcon className="size-5" aria-hidden="true" />
              </div>
              <div className="max-w-md space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Preview unavailable in embedded view
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {payload.reason}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleDownload()}
                  disabled={isDownloading}
                >
                  {isDownloading ? (
                    <Loader2Icon
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <DownloadIcon className="size-3.5" aria-hidden="true" />
                  )}
                  <span>Download securely</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                >
                  <RefreshCwIcon className="size-3.5" aria-hidden="true" />
                  <span>Retry preview</span>
                </Button>
              </div>
            </div>
          ) : (
            <div
              role="alert"
              className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center"
            >
              <div className="flex size-11 items-center justify-center rounded-2xl bg-error-soft text-error-soft-foreground">
                <AlertCircleIcon className="size-5" aria-hidden="true" />
              </div>
              <div className="max-w-md space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {payload.title}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {payload.message}
                </p>
              </div>
              {payload.retryable ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRefresh}
                  >
                    <RefreshCwIcon className="size-3.5" aria-hidden="true" />
                    <span>Refresh link</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleDownload()}
                    disabled={isDownloading}
                  >
                    <DownloadIcon className="size-3.5" aria-hidden="true" />
                    <span>Download</span>
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-3 sm:px-5">
          <div className="text-xs text-muted-foreground">
            {isExpired
              ? "Signed link expired. Refresh or download to get a fresh authorized URL."
              : "Authorized temporary link — expires automatically for your security."}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefresh}
            >
              <RefreshCwIcon className="size-3.5" aria-hidden="true" />
              <span>Refresh link</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleDownload()}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <Loader2Icon
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <DownloadIcon className="size-3.5" aria-hidden="true" />
              )}
              <span>{isDownloading ? "Preparing..." : "Download"}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
