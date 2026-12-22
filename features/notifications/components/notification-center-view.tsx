"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BellIcon,
  CheckCheckIcon,
  CheckIcon,
  ChevronRightIcon,
  Loader2Icon,
  RefreshCwIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDateTime,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  useMarkAllReadMutation,
  useMarkNotificationReadMutation,
  useMarkSelectedReadMutation,
  useNotificationUnreadCount,
  useStudentNotifications,
} from "@/features/notifications/hooks/use-notifications"
import type {
  NotificationReadStatusFilter,
  StudentNotification,
} from "@/features/notifications/types"
import {
  SUPPORTED_NOTIFICATION_TYPES,
  formatNotificationShortTime,
  getNotificationVisualMeta,
  groupNotificationsByDate,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"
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
  const canQuery = Boolean(instituteId) && !isTransitioning
  const [readFilter, setReadFilter] =
    React.useState<NotificationReadStatusFilter>("all")
  const [category, setCategory] = React.useState("")
  const [offset, setOffset] = React.useState(0)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [mobileDetailOpen, setMobileDetailOpen] = React.useState(false)
  const [selectMode, setSelectMode] = React.useState(false)
  const [checkedIds, setCheckedIds] = React.useState<Set<string>>(new Set())

  const listQuery = useStudentNotifications(
    instituteId,
    {
      read_status: readFilter,
      ...(category ? { category } : {}),
      limit: PAGE_SIZE,
      offset,
    },
    canQuery
  )
  const unreadQuery = useNotificationUnreadCount(instituteId, canQuery)

  const markReadMutation = useMarkNotificationReadMutation(instituteId)
  const markSelectedMutation = useMarkSelectedReadMutation(instituteId)
  const markAllMutation = useMarkAllReadMutation(instituteId)

  const notifications = React.useMemo(
    () => listQuery.data?.notifications ?? [],
    [listQuery.data?.notifications]
  )
  const totalCount = listQuery.data?.pagination.total ?? 0
  const unreadCount = unreadQuery.data?.unread_count ?? 0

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

  const activeNotification: StudentNotification | null = React.useMemo(() => {
    if (notifications.length === 0) return null
    if (selectedId) {
      const found = notifications.find((n) => n.id === selectedId)
      if (found) return found
    }
    return notifications[0] ?? null
  }, [notifications, selectedId])

  const handleSelectNotification = (item: StudentNotification) => {
    setSelectedId(item.id)
    if (window.matchMedia("(max-width: 1023px)").matches) {
      setMobileDetailOpen(true)
    }
    if (!item.read_at && !markReadMutation.isPending) {
      markReadMutation.mutate(item.id, {
        onError: () => {
          toast.error("Could not mark notification as read")
        },
      })
    }
  }

  const handleMarkAllRead = () => {
    if (markAllMutation.isPending || unreadCount === 0) return
    markAllMutation.mutate(undefined, {
      onSuccess: (res) => {
        toast.success(
          res.updated_count > 0
            ? `Marked ${res.updated_count} notification(s) as read`
            : "All notifications are already read"
        )
      },
      onError: () => {
        toast.error("Failed to mark all notifications as read")
      },
    })
  }

  const handleMarkSelectedRead = () => {
    const ids = [...checkedIds]
    if (ids.length === 0 || markSelectedMutation.isPending) return
    markSelectedMutation.mutate(ids, {
      onSuccess: (res) => {
        toast.success(`Marked ${res.updated_count} notification(s) as read`)
        setCheckedIds(new Set())
        setSelectMode(false)
      },
      onError: () => {
        toast.error("Failed to mark selected notifications as read")
      },
    })
  }

  const toggleChecked = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const hasPrev = offset > 0
  const hasNext = offset + PAGE_SIZE < totalCount

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Notifications
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Stay updated with your academic activities, examinations, fees and
            more.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Refresh notifications"
            disabled={listQuery.isFetching}
            onClick={() => {
              void listQuery.refetch()
              void unreadQuery.refetch()
            }}
          >
            <RefreshCwIcon
              className={cn("size-4", listQuery.isFetching && "animate-spin")}
              aria-hidden="true"
            />
          </Button>

          <Button
            type="button"
            disabled={unreadCount === 0 || markAllMutation.isPending}
            onClick={handleMarkAllRead}
            className="h-10"
          >
            {markAllMutation.isPending ? (
              <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheckIcon className="size-4" aria-hidden="true" />
            )}
            <span>Mark All as Read</span>
          </Button>
        </div>
      </div>

      {/* Filters Toolbar matching UI reference */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* All / Unread Toggle */}
          <div
            role="tablist"
            aria-label="Filter notifications by read status"
            className="inline-flex rounded-full border border-border bg-card p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={readFilter === "all"}
              onClick={() => {
                setReadFilter("all")
                setOffset(0)
              }}
              className={cn(
                "min-h-8 rounded-full px-4 text-xs font-semibold tabular-nums transition-all",
                readFilter === "all"
                  ? "bg-primary text-primary-foreground shadow-xs dark:shadow-none"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All{readFilter === "all" && !listQuery.isLoading ? ` (${totalCount})` : ""}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={readFilter === "unread"}
              onClick={() => {
                setReadFilter("unread")
                setOffset(0)
              }}
              className={cn(
                "min-h-8 rounded-full px-4 text-xs font-semibold tabular-nums transition-all",
                readFilter === "unread"
                  ? "bg-primary text-primary-foreground shadow-xs dark:shadow-none"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {/* Category Dropdown */}
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setOffset(0)
            }}
            className="h-10 rounded-xl border border-input bg-card px-3 text-xs font-medium text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40 sm:text-sm"
          >
            <option value="">All Categories</option>
            {allowedCategories.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Bulk Select Read Controls */}
        <div className="flex items-center gap-2">
          {selectMode ? (
            <>
              <Button
                type="button"
                size="sm"
                disabled={
                  checkedIds.size === 0 || markSelectedMutation.isPending
                }
                onClick={handleMarkSelectedRead}
                className="h-9"
              >
                Mark Read ({checkedIds.size})
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelectMode(false)
                  setCheckedIds(new Set())
                }}
                className="h-9"
              >
                Cancel
              </Button>
            </>
          ) : notifications.some((n) => !n.read_at) ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setSelectMode(true)}
              className="h-9"
            >
              Select
            </Button>
          ) : null}
        </div>
      </div>

      {/* Main Split Workspace matching top-left reference */}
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
        <Card>
          <CardContent className="py-12">
            <DashboardSectionEmpty
              icon={BellIcon}
              tone="info"
              title={
                readFilter === "unread"
                  ? "You're all caught up!"
                  : "No notifications yet"
              }
              description={
                readFilter === "unread"
                  ? "You have no unread notifications for this institute."
                  : "Updates about your classes, assignments, exams, results, and fees will appear here."
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Grouped List */}
          <div className="space-y-5 lg:col-span-7">
            {groups.map((group) => (
              <section key={group.label} className="space-y-2.5">
                <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </h2>
                <div className="space-y-2">
                  {group.items.map((item) => {
                    const meta = getNotificationVisualMeta(
                      item.notification_type
                    )
                    const Icon = meta.icon
                    const isUnread = !item.read_at
                    const isSelected = activeNotification?.id === item.id
                    const isChecked = checkedIds.has(item.id)
                    const shortTime = formatNotificationShortTime(
                      item.created_at,
                      timeZone
                    )

                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "flex items-center gap-2 rounded-2xl border p-3.5 transition-all sm:p-4",
                          isSelected
                            ? "border-primary/45 bg-primary-soft/55"
                            : isUnread
                              ? "border-primary/20 bg-card shadow-[0_2px_10px_rgba(15,23,42,0.03)] dark:shadow-none"
                              : "border-border bg-card hover:bg-surface-subtle/65"
                        )}
                      >
                        {selectMode ? (
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isChecked}
                            disabled={!isUnread}
                            onClick={() => toggleChecked(item.id)}
                            aria-label={`Select ${item.title}`}
                            className={cn(
                              "flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors disabled:opacity-30",
                              isChecked
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-muted-foreground/40 bg-card"
                            )}
                          >
                            {isChecked ? (
                              <CheckIcon className="size-3.5" strokeWidth={3} />
                            ) : null}
                          </button>
                        ) : (
                          <span
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              isUnread ? "bg-primary" : "bg-transparent"
                            )}
                            aria-label={isUnread ? "Unread" : undefined}
                          />
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            selectMode
                              ? isUnread && toggleChecked(item.id)
                              : handleSelectNotification(item)
                          }
                          className="flex min-w-0 flex-1 items-start gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center rounded-xl",
                              meta.tileClass
                            )}
                            aria-hidden="true"
                          >
                            <Icon className="size-5" />
                          </span>

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={cn(
                                  "truncate text-sm",
                                  isUnread
                                    ? "font-bold text-foreground"
                                    : "font-semibold text-foreground/90"
                                )}
                              >
                                {item.title}
                              </p>
                              <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                                {shortTime}
                              </span>
                            </div>
                            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                              {item.message}
                            </p>
                          </div>

                          <ChevronRightIcon
                            className="mt-2 size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}

            {hasPrev || hasNext ? (
              <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground tabular-nums">
                <span>
                  Showing {offset + 1}–
                  {Math.min(offset + notifications.length, totalCount)} of{" "}
                  {totalCount}
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!hasPrev}
                    onClick={() =>
                      setOffset((prev) => Math.max(0, prev - PAGE_SIZE))
                    }
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!hasNext}
                    onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Desktop Right Notification Details Panel */}
          <aside className="hidden lg:sticky lg:top-22 lg:col-span-5 lg:block">
            {activeNotification ? (
              <Card>
                <CardContent className="p-6">
                  <NotificationDetailBody
                    notification={activeNotification}
                    timeZone={timeZone}
                    onMarkRead={() =>
                      handleSelectNotification(activeNotification)
                    }
                    isMarkingRead={markReadMutation.isPending}
                  />
                </CardContent>
              </Card>
            ) : null}
          </aside>
        </div>
      )}

      {/* Mobile Notification Details Modal */}
      <Dialog open={mobileDetailOpen} onOpenChange={setMobileDetailOpen}>
        <DialogContent className="p-5 sm:max-w-md lg:hidden">
          <DialogTitle className="sr-only">Notification Details</DialogTitle>
          <DialogDescription className="sr-only">
            Full message and related action for this notification.
          </DialogDescription>
          {activeNotification ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <ArrowLeftIcon className="size-4" aria-hidden="true" />
                <span>Notification Details</span>
              </button>
              <NotificationDetailBody
                notification={activeNotification}
                timeZone={timeZone}
                onMarkRead={() => handleSelectNotification(activeNotification)}
                isMarkingRead={markReadMutation.isPending}
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function NotificationDetailBody({
  notification,
  timeZone,
  onMarkRead,
  isMarkingRead,
}: {
  notification: StudentNotification
  timeZone: string
  onMarkRead: () => void
  isMarkingRead: boolean
}) {
  const meta = getNotificationVisualMeta(notification.notification_type)
  const Icon = meta.icon
  const action = resolveNotificationActionLink(notification)
  const createdAt = formatInstituteDateTime(notification.created_at, timeZone)
  const readAt = formatInstituteDateTime(notification.read_at, timeZone)

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-2xl",
              meta.tileClass
            )}
            aria-hidden="true"
          >
            <Icon className="size-6" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-base font-bold leading-snug text-foreground">
              {notification.title}
            </h3>
            {createdAt ? (
              <p className="text-xs text-muted-foreground tabular-nums">
                {createdAt}
              </p>
            ) : null}
          </div>
        </div>

        <Badge
          variant={meta.badgeVariant}
          className="shrink-0 rounded-md px-2.5 py-0.5 text-[11px]"
        >
          {meta.label}
        </Badge>
      </div>

      <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
        {notification.message}
      </p>

      <dl className="divide-y divide-border/70 rounded-xl border border-border bg-surface-subtle px-4 text-xs">
        <div className="flex items-center justify-between gap-2 py-2.5">
          <dt className="text-muted-foreground">Category</dt>
          <dd className="font-semibold text-foreground">{meta.label}</dd>
        </div>
        <div className="flex items-center justify-between gap-2 py-2.5">
          <dt className="text-muted-foreground">Status</dt>
          <dd className="font-semibold text-foreground">
            {notification.read_at ? "Read" : "Unread"}
          </dd>
        </div>
        {readAt ? (
          <div className="flex items-center justify-between gap-2 py-2.5">
            <dt className="text-muted-foreground">Read On</dt>
            <dd className="font-semibold text-foreground tabular-nums">
              {readAt}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="flex flex-wrap gap-2.5">
        {action ? (
          <Link
            href={action.href}
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "flex-1"
            )}
          >
            <span>{action.label}</span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
        ) : null}

        {action?.secondaryHref && action.secondaryLabel ? (
          <Link
            href={action.secondaryHref}
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              "flex-1"
            )}
          >
            {action.secondaryLabel}
          </Link>
        ) : null}

        {!notification.read_at ? (
          <Button
            type="button"
            variant="outline"
            disabled={isMarkingRead}
            onClick={onMarkRead}
          >
            Mark as Read
          </Button>
        ) : null}
      </div>
    </div>
  )
}
