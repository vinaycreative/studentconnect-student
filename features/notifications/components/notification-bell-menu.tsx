"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BellIcon,
  Loader2Icon,
  RefreshCwIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { resolveSafeTimeZone } from "@/features/dashboard/utils"
import {
  useMarkAllReadMutation,
  useMarkNotificationReadMutation,
  useStudentNotifications,
} from "@/features/notifications/hooks/use-notifications"
import type { StudentNotification } from "@/features/notifications/types"
import {
  formatNotificationShortTime,
  formatUnreadCountBadge,
  getNotificationBellAriaLabel,
  getNotificationVisualMeta,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"
import { normalizeHttpError } from "@/lib/http"
import { cn } from "@/lib/utils"

type NotificationBellMenuProps = {
  instituteId: string
  timeZone?: string | null
  unreadCount?: number | null
  unreadCountLoading?: boolean
  unreadCountError?: boolean
}

function NotificationPanelContent({
  items,
  isLoading,
  isError,
  onRetry,
  unreadCount,
  unreadCountLoading,
  unreadCountError,
  timeZone,
  markAllPending,
  pendingNotificationId,
  onMarkAllRead,
  onSelectNotification,
  onClose,
  showHeadingTitle = true,
}: {
  items: StudentNotification[]
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  unreadCount?: number | null
  unreadCountLoading: boolean
  unreadCountError: boolean
  timeZone: string
  markAllPending: boolean
  pendingNotificationId: string | null
  onMarkAllRead: () => void
  onSelectNotification: (item: StudentNotification) => void
  onClose: () => void
  showHeadingTitle?: boolean
}) {
  const unreadBadge = formatUnreadCountBadge(unreadCount)
  const hasKnownUnread =
    !unreadCountError &&
    !unreadCountLoading &&
    typeof unreadCount === "number" &&
    unreadCount > 0
  const hasAnyLoadedUnread = items.some((item) => !item.read_at)
  const canMarkAll = !markAllPending && (hasKnownUnread || hasAnyLoadedUnread)

  const statusText = unreadCountError
    ? "Count unavailable"
    : unreadCountLoading
      ? "Checking unread..."
      : unreadBadge
        ? `${unreadBadge} unread`
        : "All caught up"

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          {showHeadingTitle ? (
            <p className="text-sm font-bold text-foreground">Notifications</p>
          ) : null}
          <p
            className={cn(
              "text-xs tabular-nums",
              unreadCountError
                ? "text-error-soft-foreground"
                : unreadBadge
                  ? "font-medium text-primary"
                  : "text-muted-foreground"
            )}
          >
            {statusText}
          </p>
        </div>

        <button
          type="button"
          disabled={!canMarkAll}
          onClick={onMarkAllRead}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:no-underline"
        >
          {markAllPending ? (
            <Loader2Icon className="size-3 animate-spin" aria-hidden="true" />
          ) : null}
          <span>Mark all as read</span>
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-2.5 p-4" role="status" aria-label="Loading notifications">
          <div className="h-14 animate-pulse rounded-xl bg-muted" />
          <div className="h-14 animate-pulse rounded-xl bg-muted" />
          <div className="h-14 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : isError ? (
        <div
          className="flex flex-col items-center gap-2.5 px-4 py-8 text-center"
          role="alert"
        >
          <span
            className="flex size-10 items-center justify-center rounded-xl bg-error-soft text-error-soft-foreground"
            aria-hidden="true"
          >
            <AlertCircleIcon className="size-5" />
          </span>
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-foreground">
              Unable to load notifications
            </p>
            <p className="text-xs text-muted-foreground">
              Please try again in a moment.
            </p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <RefreshCwIcon className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center">
          <span
            className="flex size-10 items-center justify-center rounded-xl bg-surface-subtle text-muted-foreground"
            aria-hidden="true"
          >
            <BellIcon className="size-5" />
          </span>
          <p className="text-xs font-semibold text-foreground">
            No notifications yet
          </p>
          <p className="text-xs text-muted-foreground">
            Updates from your institute will appear here.
          </p>
        </div>
      ) : (
        <ul className="max-h-80 divide-y divide-border/70 overflow-y-auto overscroll-contain">
          {items.map((item) => {
            const meta = getNotificationVisualMeta(item.notification_type)
            const Icon = meta.icon
            const isUnread = !item.read_at
            const isPending = pendingNotificationId === item.id

            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => onSelectNotification(item)}
                  className={cn(
                    "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors outline-none hover:bg-surface-subtle focus-visible:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40 disabled:opacity-60",
                    isUnread && "bg-primary-soft/35"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-xl",
                      meta.tileClass
                    )}
                    aria-hidden="true"
                  >
                    {isPending ? (
                      <Loader2Icon className="size-4 animate-spin" />
                    ) : (
                      <Icon className="size-4.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          "truncate text-xs",
                          isUnread
                            ? "font-bold text-foreground"
                            : "font-semibold text-foreground/85"
                        )}
                      >
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                        {formatNotificationShortTime(item.created_at, timeZone)}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {item.message}
                    </p>
                  </div>
                  {isUnread ? (
                    <span
                      className="mt-2 size-2 shrink-0 rounded-full bg-primary"
                      aria-label="Unread"
                    />
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="border-t border-border p-2.5 text-center">
        <Link
          href="/notifications"
          onClick={onClose}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <span>View All Notifications</span>
          <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

export function NotificationBellMenu({
  instituteId,
  timeZone,
  unreadCount,
  unreadCountLoading = false,
  unreadCountError = false,
}: NotificationBellMenuProps) {
  const router = useRouter()
  const safeTz = resolveSafeTimeZone(timeZone)

  const [desktopOpen, setDesktopOpen] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const isAnyOpen = desktopOpen || mobileOpen

  const recentQuery = useStudentNotifications(
    instituteId,
    { read_status: "all", limit: 5, offset: 0 },
    Boolean(instituteId) && isAnyOpen
  )
  const markReadMutation = useMarkNotificationReadMutation(instituteId)
  const markAllMutation = useMarkAllReadMutation(instituteId)

  const items = recentQuery.data?.notifications ?? []
  const badgeText =
    unreadCountLoading || unreadCountError
      ? null
      : formatUnreadCountBadge(unreadCount)
  const ariaLabel = getNotificationBellAriaLabel(unreadCount, {
    isLoading: unreadCountLoading,
    isError: unreadCountError,
  })

  const pendingNotificationId = markReadMutation.isPending
    ? (markReadMutation.variables ?? null)
    : null

  const handleMarkAllRead = React.useCallback(() => {
    if (markAllMutation.isPending) return
    markAllMutation.mutate(undefined, {
      onError: (err) => {
        const normalized = normalizeHttpError(err)
        toast.error("Could not mark all notifications as read", {
          description: normalized.message,
        })
      },
    })
  }, [markAllMutation])

  const handleSelectNotification = React.useCallback(
    (item: StudentNotification) => {
      const action = resolveNotificationActionLink(item)
      const isUnread = !item.read_at

      if (isUnread) {
        if (markReadMutation.isPending && markReadMutation.variables === item.id) {
          return
        }
        markReadMutation.mutate(item.id, {
          onSuccess: () => {
            if (action?.href) {
              setDesktopOpen(false)
              setMobileOpen(false)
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
        setDesktopOpen(false)
        setMobileOpen(false)
        router.push(action.href)
      }
    },
    [markReadMutation, router]
  )

  const bellIconAndBadge = (
    <>
      <BellIcon className="size-5" aria-hidden="true" />
      {badgeText ? (
        <span
          aria-hidden="true"
          className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold leading-4 text-error-foreground tabular-nums"
        >
          {badgeText}
        </span>
      ) : null}
    </>
  )

  const triggerClassName =
    "relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"

  return (
    <>
      {/* Mobile: responsive bottom sheet reusing Dialog */}
      <div className="sm:hidden">
        <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
          <DialogTrigger aria-label={ariaLabel} className={triggerClassName}>
            {bellIconAndBadge}
          </DialogTrigger>
          <DialogContent
            className="p-0 pb-[env(safe-area-inset-bottom)]"
            closeButtonClassName="top-2.5 right-3"
          >
            <div className="px-4 pt-4 pb-1">
              <DialogTitle className="text-base font-bold">
                Notifications
              </DialogTitle>
            </div>
            <NotificationPanelContent
              items={items}
              isLoading={recentQuery.isLoading}
              isError={recentQuery.isError}
              onRetry={() => void recentQuery.refetch()}
              unreadCount={unreadCount}
              unreadCountLoading={unreadCountLoading}
              unreadCountError={unreadCountError}
              timeZone={safeTz}
              markAllPending={markAllMutation.isPending}
              pendingNotificationId={pendingNotificationId}
              onMarkAllRead={handleMarkAllRead}
              onSelectNotification={handleSelectNotification}
              onClose={() => setMobileOpen(false)}
              showHeadingTitle={false}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Desktop/Tablet: compact dropdown */}
      <div className="hidden sm:block">
        <DropdownMenu open={desktopOpen} onOpenChange={setDesktopOpen}>
          <DropdownMenuTrigger
            aria-label={ariaLabel}
            className={triggerClassName}
          >
            {bellIconAndBadge}
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-[360px] p-0">
            <NotificationPanelContent
              items={items}
              isLoading={recentQuery.isLoading}
              isError={recentQuery.isError}
              onRetry={() => void recentQuery.refetch()}
              unreadCount={unreadCount}
              unreadCountLoading={unreadCountLoading}
              unreadCountError={unreadCountError}
              timeZone={safeTz}
              markAllPending={markAllMutation.isPending}
              pendingNotificationId={pendingNotificationId}
              onMarkAllRead={handleMarkAllRead}
              onSelectNotification={handleSelectNotification}
              onClose={() => setDesktopOpen(false)}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  )
}
