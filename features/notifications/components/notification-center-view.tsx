"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRightIcon,
  BellIcon,
  CheckCheckIcon,
  ChevronDownIcon,
  FilterIcon,
  Loader2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { resolveSafeTimeZone } from "@/features/dashboard/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { getStudentNotifications } from "@/features/notifications/api"
import {
  useMarkAllReadMutation,
  useMarkNotificationReadMutation,
  useNotificationUnreadCount,
  useStudentNotifications,
} from "@/features/notifications/hooks/use-notifications"
import type {
  NotificationReadStatusFilter,
  StudentNotification,
} from "@/features/notifications/types"
import {
  SUPPORTED_NOTIFICATION_TYPES,
  formatNotificationRelativeTime,
  formatUnreadCountBadge,
  getNotificationVisualMeta,
  mergeUniqueNotifications,
  groupNotificationsByDate,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"
import { normalizeHttpError } from "@/lib/http"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 30

export function NotificationCenterView() {
  const { activeInstituteId, isTransitioning, institute, hasEntitlement } =
    useActiveInstituteContext()
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <NotificationCenterContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
      hasEntitlement={hasEntitlement}
    />
  )
}

function NotificationCenterContent({
  instituteId,
  isTransitioning,
  timeZone,
  hasEntitlement,
}: {
  instituteId: string
  isTransitioning: boolean
  timeZone: string
  hasEntitlement: (key: "academic.enabled" | "fees.enabled") => boolean
}) {
  const router = useRouter()
  const canQuery = Boolean(instituteId) && !isTransitioning
  const [readFilter, setReadFilter] =
    React.useState<NotificationReadStatusFilter>("all")
  const [category, setCategory] = React.useState("")
  const [mobileFilterOpen, setMobileFilterOpen] = React.useState(false)
  const [extraItems, setExtraItems] = React.useState<StudentNotification[]>([])
  const [isLoadingMore, setIsLoadingMore] = React.useState(false)
  const [loadMoreError, setLoadMoreError] = React.useState<string | null>(null)
  const filterEpochRef = React.useRef(0)

  const listQuery = useStudentNotifications(
    instituteId,
    {
      read_status: readFilter,
      ...(category ? { category } : {}),
      limit: PAGE_SIZE,
      offset: 0,
    },
    canQuery
  )
  const unreadQuery = useNotificationUnreadCount(instituteId, canQuery)

  const markReadMutation = useMarkNotificationReadMutation(instituteId)
  const markAllMutation = useMarkAllReadMutation(instituteId)

  const firstPageNotifications = React.useMemo(
    () => listQuery.data?.notifications ?? [],
    [listQuery.data?.notifications]
  )
  const notifications = React.useMemo(
    () => mergeUniqueNotifications(firstPageNotifications, extraItems),
    [firstPageNotifications, extraItems]
  )
  const totalCount = listQuery.data?.pagination.total ?? 0
  const hasUnreadData =
    !unreadQuery.isLoading &&
    !unreadQuery.isError &&
    typeof unreadQuery.data?.unread_count === "number"
  const unreadCount = hasUnreadData ? unreadQuery.data!.unread_count : null
  const unreadBadge = formatUnreadCountBadge(unreadCount)
  const hasMore = notifications.length < totalCount

  const allowedCategories = React.useMemo(
    () =>
      SUPPORTED_NOTIFICATION_TYPES.filter(
        (opt) => !opt.entitlement || hasEntitlement(opt.entitlement)
      ),
    [hasEntitlement]
  )

  const groups = React.useMemo(
    () => groupNotificationsByDate(notifications, timeZone),
    [notifications, timeZone]
  )

  const resetPagination = () => {
    filterEpochRef.current += 1
    setExtraItems([])
    setIsLoadingMore(false)
    setLoadMoreError(null)
  }

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore || !canQuery) return
    const currentEpoch = filterEpochRef.current
    const nextOffset = notifications.length
    setIsLoadingMore(true)
    setLoadMoreError(null)
    try {
      const page = await getStudentNotifications({
        institute_id: instituteId,
        read_status: readFilter,
        ...(category ? { category } : {}),
        limit: PAGE_SIZE,
        offset: nextOffset,
      })
      if (filterEpochRef.current !== currentEpoch) return
      setExtraItems((prev) =>
        mergeUniqueNotifications(prev, page.notifications)
      )
    } catch (err) {
      if (filterEpochRef.current !== currentEpoch) return
      const normalized = normalizeHttpError(err)
      setLoadMoreError(
        normalized.message || "Could not load more notifications."
      )
    } finally {
      if (filterEpochRef.current === currentEpoch) {
        setIsLoadingMore(false)
      }
    }
  }

  const handleSelectNotification = (item: StudentNotification) => {
    const action = resolveNotificationActionLink(item)
    const isUnread = !item.read_at

    if (isUnread) {
      if (markReadMutation.isPending && markReadMutation.variables === item.id) {
        return
      }
      markReadMutation.mutate(item.id, {
        onSuccess: (updated) => {
          setExtraItems((prev) =>
            readFilter === "unread"
              ? prev.filter((n) => n.id !== item.id)
              : prev.map((n) =>
                  n.id === item.id ? { ...n, read_at: updated.read_at } : n
                )
          )
          if (action?.href) {
            router.push(action.href)
          }
        },
        onError: (err) => {
          const normalized = normalizeHttpError(err)
          toast.error("Could not mark notification as read", {
            description: normalized.message,
          })
        },
      })
      return
    }

    if (action?.href) {
      router.push(action.href)
    }
  }

  const handleMarkAllRead = () => {
    if (markAllMutation.isPending || !unreadCount) return
    markAllMutation.mutate(undefined, {
      onSuccess: (res) => {
        const nowIso = new Date().toISOString()
        setExtraItems((prev) =>
          readFilter === "unread"
            ? []
            : prev.map((n) => (n.read_at ? n : { ...n, read_at: nowIso }))
        )
        toast.success(
          res.updated_count > 0
            ? `Marked ${res.updated_count} notification(s) as read`
            : "All notifications are already read"
        )
      },
      onError: (err) => {
        const normalized = normalizeHttpError(err)
        toast.error("Failed to mark all notifications as read", {
          description: normalized.message,
        })
      },
    })
  }

  const pendingNotificationId = markReadMutation.isPending
    ? (markReadMutation.variables ?? null)
    : null

  const activeCategoryLabel =
    allowedCategories.find((opt) => opt.value === category)?.label ??
    "All categories"

  const emptyTitle =
    readFilter === "unread" && category
      ? "No unread notifications in this category"
      : readFilter === "unread"
        ? "You're all caught up!"
        : category
          ? "No notifications match this category"
          : "No notifications yet"

  const emptyDescription =
    readFilter === "unread"
      ? "You have no unread notifications matching the current filter."
      : category
        ? "Try clearing the category filter to view all notifications."
        : "Updates about your classes, assignments, exams, results, and fees will appear here."

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      {/* Minimal heading + Mark all as read */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Notifications
        </h1>

        {/* Desktop outlined pill */}
        <button
          type="button"
          disabled={!unreadCount || markAllMutation.isPending}
          title="Marks all unread notifications across all categories as read"
          aria-label="Mark all unread notifications across all categories as read"
          onClick={handleMarkAllRead}
          className="hidden h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-45 sm:inline-flex"
        >
          {markAllMutation.isPending ? (
            <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCheckIcon className="size-3.5" aria-hidden="true" />
          )}
          <span>Mark all as read</span>
        </button>

        {/* Mobile compact check-check icon action */}
        <button
          type="button"
          disabled={!unreadCount || markAllMutation.isPending}
          title="Marks all unread notifications across all categories as read"
          aria-label="Mark all unread notifications across all categories as read"
          onClick={handleMarkAllRead}
          className={cn(
            "inline-flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-35 sm:hidden",
            unreadCount ? "text-primary" : "text-muted-foreground"
          )}
        >
          {markAllMutation.isPending ? (
            <Loader2Icon className="size-4.5 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCheckIcon className="size-4.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Filter notifications by read status"
            className="inline-flex items-center gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={readFilter === "all"}
              onClick={() => {
                if (readFilter === "all") return
                setReadFilter("all")
                resetPagination()
              }}
              className={cn(
                "h-9 rounded-xl px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                readFilter === "all"
                  ? "bg-muted font-semibold text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              )}
            >
              All
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={readFilter === "unread"}
              onClick={() => {
                if (readFilter === "unread") return
                setReadFilter("unread")
                resetPagination()
              }}
              className={cn(
                "h-9 rounded-xl px-3.5 text-sm font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                readFilter === "unread"
                  ? "bg-muted font-semibold text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              )}
            >
              Unread{hasUnreadData ? ` (${unreadBadge ?? 0})` : ""}
            </button>
          </div>

          {/* Mobile compact filter button opening category bottom sheet */}
          <div className="sm:hidden">
            <Dialog open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
              <DialogTrigger
                aria-label={`Filter by category (${activeCategoryLabel})`}
                className={cn(
                  "inline-flex size-9 items-center justify-center rounded-xl border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                  category
                    ? "border-primary/40 bg-primary-soft text-primary"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <FilterIcon className="size-4" aria-hidden="true" />
              </DialogTrigger>
              <DialogContent className="p-0 pb-[env(safe-area-inset-bottom)]">
                <div className="border-b border-border px-5 pt-4 pb-3">
                  <DialogTitle className="text-base font-semibold">
                    Filter by category
                  </DialogTitle>
                </div>
                <ul className="max-h-80 divide-y divide-border/70 overflow-y-auto">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory("")
                        resetPagination()
                        setMobileFilterOpen(false)
                      }}
                      className={cn(
                        "flex w-full items-center justify-between px-5 py-3 text-left text-sm transition-colors hover:bg-muted",
                        !category
                          ? "font-semibold text-primary"
                          : "text-foreground"
                      )}
                    >
                      <span>All categories</span>
                    </button>
                  </li>
                  {allowedCategories.map((opt) => (
                    <li key={opt.value}>
                      <button
                        type="button"
                        onClick={() => {
                          setCategory(opt.value)
                          resetPagination()
                          setMobileFilterOpen(false)
                        }}
                        className={cn(
                          "flex w-full items-center justify-between px-5 py-3 text-left text-sm transition-colors hover:bg-muted",
                          category === opt.value
                            ? "font-semibold text-primary"
                            : "text-foreground"
                        )}
                      >
                        <span>{opt.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Desktop full-width category selector */}
        <div className="relative hidden sm:block">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              resetPagination()
            }}
            className="h-11 w-full appearance-none rounded-xl border border-border bg-card px-4 pr-10 text-sm text-foreground outline-none transition-colors hover:border-border/80 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <option value="">All categories</option>
            {allowedCategories.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon
            className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Main Content */}
      {listQuery.isLoading ? (
        <DashboardSectionSkeleton rows={5} />
      ) : listQuery.isError ? (
        <DashboardSectionError
          title="Could not load notifications"
          message="Please try again to fetch your notifications."
          retryable
          onRetry={() => void listQuery.refetch()}
        />
      ) : notifications.length === 0 ? (
        <div className="space-y-4 rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <DashboardSectionEmpty
            icon={BellIcon}
            tone="info"
            title={emptyTitle}
            description={emptyDescription}
          />
          {category ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setCategory("")
                resetPagination()
              }}
            >
              Clear category filter
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.label} className="space-y-2.5">
              <h2 className="text-xs font-medium text-muted-foreground">
                {group.label}
              </h2>

              <ul className="divide-y divide-border overflow-hidden border-y border-border bg-card sm:rounded-2xl sm:border">
                {group.items.map((item) => {
                  const meta = getNotificationVisualMeta(item.notification_type)
                  const Icon = meta.icon
                  const isUnread = !item.read_at
                  const isPending = pendingNotificationId === item.id
                  const relativeTime = formatNotificationRelativeTime(
                    item.created_at,
                    timeZone
                  )
                  const action = resolveNotificationActionLink(item)

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleSelectNotification(item)}
                        className={cn(
                          "flex w-full items-start gap-3.5 px-1 py-4 text-left transition-colors outline-none hover:bg-surface-subtle focus-visible:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40 disabled:opacity-60 sm:px-5",
                          !isUnread && "bg-card"
                        )}
                      >
                        <span className="sr-only">
                          {isUnread
                            ? "Unread notification: "
                            : "Read notification: "}
                        </span>

                        <span
                          className={cn(
                            "flex size-10 shrink-0 items-center justify-center rounded-xl",
                            meta.tileClass
                          )}
                          aria-hidden="true"
                        >
                          {isPending ? (
                            <Loader2Icon className="size-4.5 animate-spin" />
                          ) : (
                            <Icon className="size-4.5" />
                          )}
                        </span>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-3">
                            <p
                              className={cn(
                                "text-sm leading-snug",
                                isUnread
                                  ? "font-semibold text-foreground"
                                  : "font-medium text-foreground/85"
                              )}
                            >
                              {item.title}
                            </p>
                            {isUnread ? (
                              <span
                                className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                                aria-hidden="true"
                              />
                            ) : null}
                          </div>

                          <p className="text-sm leading-relaxed text-muted-foreground">
                            {item.message}
                          </p>

                          {relativeTime ? (
                            <p className="text-xs text-muted-foreground/90 tabular-nums">
                              {relativeTime}
                            </p>
                          ) : null}

                          {action ? (
                            <span className="inline-flex items-center gap-1 pt-0.5 text-sm font-medium text-primary">
                              <span>{action.label}</span>
                              <ArrowRightIcon
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </span>
                          ) : null}
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}

          {/* Footer / Load More */}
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
                  Showing {notifications.length} of {totalCount} notifications
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground tabular-nums">
                <span className="hidden sm:inline">
                  Showing {notifications.length} notification
                  {notifications.length === 1 ? "" : "s"}
                </span>
                <span className="sm:hidden">You&apos;re up to date</span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
