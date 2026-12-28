"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRightIcon,
  Loader2Icon,
  MegaphoneIcon,
  PaperclipIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { resolveSafeTimeZone } from "@/features/dashboard/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { getStudentAnnouncements } from "@/features/notifications/api"
import { useStudentAnnouncements } from "@/features/notifications/hooks/use-notifications"
import type { StudentAnnouncement } from "@/features/notifications/types"
import {
  formatAnnouncementDate,
  getAnnouncementLabel,
  mergeUniqueAnnouncements,
} from "@/features/notifications/utils"
import { normalizeHttpError } from "@/lib/http"

const PAGE_SIZE = 20

export function AnnouncementsListView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={4} />
  }

  return (
    <AnnouncementsListContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
    />
  )
}

function AnnouncementsListContent({
  instituteId,
  isTransitioning,
  timeZone,
}: {
  instituteId: string
  isTransitioning: boolean
  timeZone: string
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning
  const [extraItems, setExtraItems] = React.useState<StudentAnnouncement[]>([])
  const [isLoadingMore, setIsLoadingMore] = React.useState(false)
  const [loadMoreError, setLoadMoreError] = React.useState<string | null>(null)
  const [hasMoreOverride, setHasMoreOverride] = React.useState<boolean | null>(
    null
  )

  const listQuery = useStudentAnnouncements(
    instituteId,
    { limit: PAGE_SIZE, offset: 0 },
    canQuery
  )

  const firstPage = React.useMemo(
    () => listQuery.data?.announcements ?? [],
    [listQuery.data?.announcements]
  )
  const announcements = React.useMemo(
    () => mergeUniqueAnnouncements(firstPage, extraItems),
    [firstPage, extraItems]
  )
  const totalCount = listQuery.data?.pagination.total ?? 0
  const hasMore =
    hasMoreOverride ?? listQuery.data?.pagination.has_more ?? false

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore || !canQuery) return
    setIsLoadingMore(true)
    setLoadMoreError(null)
    try {
      const page = await getStudentAnnouncements(instituteId, {
        limit: PAGE_SIZE,
        offset: announcements.length,
      })
      setExtraItems((prev) =>
        mergeUniqueAnnouncements(prev, page.announcements)
      )
      setHasMoreOverride(page.pagination.has_more)
    } catch (err) {
      const normalized = normalizeHttpError(err)
      setLoadMoreError(
        normalized.message || "Could not load more announcements."
      )
    } finally {
      setIsLoadingMore(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        Announcements
      </h1>

      {listQuery.isLoading ? (
        <DashboardSectionSkeleton rows={4} />
      ) : listQuery.isError ? (
        <DashboardSectionError
          title="Could not load announcements"
          message="Please try again to fetch announcements for your institute."
          retryable
          onRetry={() => void listQuery.refetch()}
        />
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <DashboardSectionEmpty
            icon={MegaphoneIcon}
            tone="info"
            title="No announcements yet"
            description="Published announcements from your institute will appear here."
          />
        </div>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-3 sm:space-y-4">
            {announcements.map((item) => {
              const label = getAnnouncementLabel(item.priority)
              const dateText = formatAnnouncementDate(
                item.published_at,
                timeZone
              )
              const detailHref = `/announcements/${encodeURIComponent(item.id)}`

              return (
                <li key={item.id}>
                  <article className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-border/80 sm:p-5">
                    {/* Desktop layout matching UI reference */}
                    <div className="hidden gap-4 sm:flex">
                      <span
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"
                        aria-hidden="true"
                      >
                        <MegaphoneIcon className="size-4.5" />
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs font-medium text-muted-foreground">
                            {label}
                          </p>
                          {dateText ? (
                            <time
                              dateTime={item.published_at}
                              className="shrink-0 text-xs text-muted-foreground tabular-nums"
                            >
                              {dateText}
                            </time>
                          ) : null}
                        </div>

                        <h2 className="text-base font-semibold leading-snug text-foreground">
                          <Link
                            href={detailHref}
                            className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/40"
                          >
                            {item.title}
                          </Link>
                        </h2>

                        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {item.content}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 pt-1">
                          <Link
                            href={detailHref}
                            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/40"
                          >
                            <span>Read announcement</span>
                            <ArrowRightIcon
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          </Link>

                          {item.attachments.length > 0 ? (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <PaperclipIcon
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {item.attachments.length}{" "}
                                {item.attachments.length === 1
                                  ? "attachment"
                                  : "attachments"}
                              </span>
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Mobile layout matching UI reference */}
                    <div className="space-y-2.5 sm:hidden">
                      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <MegaphoneIcon
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{label}</span>
                      </div>

                      <h2 className="text-base font-semibold leading-snug text-foreground">
                        <Link
                          href={detailHref}
                          className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/40"
                        >
                          {item.title}
                        </Link>
                      </h2>

                      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {item.content}
                      </p>

                      {item.attachments.length > 0 ? (
                        <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <PaperclipIcon
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          <span>
                            {item.attachments.length}{" "}
                            {item.attachments.length === 1
                              ? "attachment"
                              : "attachments"}
                          </span>
                        </p>
                      ) : null}

                      <div className="flex items-center justify-between gap-3 pt-1">
                        {dateText ? (
                          <time
                            dateTime={item.published_at}
                            className="text-xs text-muted-foreground tabular-nums"
                          >
                            {dateText}
                          </time>
                        ) : (
                          <span />
                        )}

                        <Link
                          href={detailHref}
                          className="rounded-sm text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/40"
                        >
                          Read more
                        </Link>
                      </div>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>

          {/* Footer / Load more */}
          <div className="flex flex-col items-center gap-2.5 pt-2 pb-4 text-center">
            {loadMoreError ? (
              <p role="alert" className="text-xs text-error-soft-foreground">
                {loadMoreError}
              </p>
            ) : null}

            {hasMore ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isLoadingMore}
                  onClick={() => void handleLoadMore()}
                  className="rounded-full px-5"
                >
                  {isLoadingMore ? (
                    <Loader2Icon
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>{loadMoreError ? "Retry Load More" : "Load more"}</span>
                </Button>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Showing {announcements.length} of {totalCount} announcements
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground tabular-nums">
                Showing {announcements.length} announcement
                {announcements.length === 1 ? "" : "s"}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
