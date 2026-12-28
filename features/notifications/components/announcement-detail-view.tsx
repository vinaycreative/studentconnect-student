"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  DownloadIcon,
  InfoIcon,
  Loader2Icon,
  MegaphoneIcon,
  PaperclipIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDateTime,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  useStudentAnnouncementAttachmentUrlMutation,
  useStudentAnnouncementDetail,
} from "@/features/notifications/hooks/use-notifications"
import type { AnnouncementAttachment } from "@/features/notifications/types"
import {
  formatAnnouncementDate,
  formatAttachmentSize,
  getAnnouncementLabel,
} from "@/features/notifications/utils"
import { normalizeHttpError } from "@/lib/http"
import { cn } from "@/lib/utils"

export function AnnouncementDetailView({
  announcementId,
}: {
  announcementId: string
}) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={4} />
  }

  return (
    <AnnouncementDetailContent
      key={`${activeInstituteId}:${announcementId}`}
      instituteId={activeInstituteId}
      announcementId={announcementId}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
    />
  )
}

function AnnouncementDetailContent({
  instituteId,
  announcementId,
  isTransitioning,
  timeZone,
}: {
  instituteId: string
  announcementId: string
  isTransitioning: boolean
  timeZone: string
}) {
  const canQuery =
    Boolean(instituteId) && Boolean(announcementId) && !isTransitioning
  const detailQuery = useStudentAnnouncementDetail(
    instituteId,
    announcementId,
    canQuery
  )
  const attachmentUrlMutation =
    useStudentAnnouncementAttachmentUrlMutation(instituteId)
  const [downloadingFileId, setDownloadingFileId] = React.useState<
    string | null
  >(null)

  const handleDownloadAttachment = (attachment: AnnouncementAttachment) => {
    if (downloadingFileId) return
    setDownloadingFileId(attachment.file_id)
    attachmentUrlMutation.mutate(
      { announcementId, fileId: attachment.file_id },
      {
        onSuccess: (result) => {
          window.open(result.url, "_blank", "noopener,noreferrer")
        },
        onError: (err) => {
          const normalized = normalizeHttpError(err)
          toast.error("Could not open attachment", {
            description:
              normalized.status === 404
                ? "This attachment is no longer available."
                : normalized.message,
          })
        },
        onSettled: () => {
          setDownloadingFileId(null)
        },
      }
    )
  }

  const backLink = (
    <Link
      href="/announcements"
      className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <ArrowLeftIcon className="size-4" aria-hidden="true" />
      <span>Back to announcements</span>
    </Link>
  )

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-5">
        {backLink}
        <DashboardSectionSkeleton rows={4} />
      </div>
    )
  }

  if (detailQuery.isError) {
    const normalized = normalizeHttpError(detailQuery.error)
    const isUnavailable =
      normalized.status === 404 || normalized.status === 403

    return (
      <div className="mx-auto w-full max-w-4xl space-y-5">
        {backLink}
        {isUnavailable ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <span
              className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground"
              aria-hidden="true"
            >
              <AlertCircleIcon className="size-5" />
            </span>
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-foreground">
                Announcement unavailable
              </h1>
              <p className="text-sm text-muted-foreground">
                This announcement may have expired, been withdrawn, or is not
                available for your account.
              </p>
            </div>
            <Link
              href="/announcements"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              View all announcements
            </Link>
            <Link
              href="/notifications"
              className="rounded-sm text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              Back to notifications
            </Link>
          </div>
        ) : (
          <DashboardSectionError
            title="Could not load announcement"
            message={normalized.message || "Please try again in a moment."}
            retryable
            onRetry={() => void detailQuery.refetch()}
          />
        )}
      </div>
    )
  }

  const announcement = detailQuery.data
  if (!announcement) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-5">
        {backLink}
      </div>
    )
  }

  const label = getAnnouncementLabel(announcement.priority)
  const publishedDate = formatAnnouncementDate(
    announcement.published_at,
    timeZone
  )
  const publishedDateTime = formatInstituteDateTime(
    announcement.published_at,
    timeZone
  )
  const expiresDate = announcement.expires_at
    ? formatAnnouncementDate(announcement.expires_at, timeZone)
    : null

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      {backLink}

      <article className="space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-7">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"
                aria-hidden="true"
              >
                <MegaphoneIcon className="size-4" />
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                {label}
              </span>
              {announcement.priority === "important" ? (
                <Badge variant="warning" className="text-[11px]">
                  Important
                </Badge>
              ) : null}
            </div>

            {publishedDate ? (
              <time
                dateTime={announcement.published_at}
                title={publishedDateTime ?? undefined}
                className="text-xs text-muted-foreground tabular-nums"
              >
                {publishedDateTime || publishedDate}
              </time>
            ) : null}
          </div>

          <h1 className="text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
            {announcement.title}
          </h1>
        </div>

        {announcement.corrected_from_announcement_id ? (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
            <InfoIcon className="size-4 shrink-0" aria-hidden="true" />
            <span>This announcement updates a previously published notice.</span>
          </div>
        ) : null}

        <div className="border-t border-border pt-5">
          <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap break-words sm:text-base">
            {announcement.content}
          </p>
        </div>

        {announcement.attachments.length > 0 ? (
          <section
            aria-label="Attachments"
            className="space-y-3 border-t border-border pt-5"
          >
            <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <PaperclipIcon className="size-3.5" aria-hidden="true" />
              <span>Attachments ({announcement.attachments.length})</span>
            </h2>

            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
              {announcement.attachments.map((attachment) => {
                const isDownloading = downloadingFileId === attachment.file_id
                const sizeLabel = formatAttachmentSize(attachment.size_bytes)

                return (
                  <li
                    key={attachment.file_id}
                    className="flex items-center justify-between gap-3 bg-surface-subtle/50 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {attachment.original_filename}
                      </p>
                      {sizeLabel ? (
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {sizeLabel}
                        </p>
                      ) : null}
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={Boolean(downloadingFileId)}
                      onClick={() => handleDownloadAttachment(attachment)}
                      aria-label={`Download ${attachment.original_filename}`}
                    >
                      {isDownloading ? (
                        <Loader2Icon
                          className="size-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <DownloadIcon
                          className="size-3.5"
                          aria-hidden="true"
                        />
                      )}
                      <span>Download</span>
                    </Button>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}

        {expiresDate ? (
          <p className="border-t border-border pt-4 text-xs text-muted-foreground">
            Available until {expiresDate}.
          </p>
        ) : null}
      </article>
    </div>
  )
}
