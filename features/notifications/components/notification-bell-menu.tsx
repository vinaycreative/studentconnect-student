"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRightIcon, BellIcon } from "lucide-react"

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
import {
  formatNotificationShortTime,
  getNotificationVisualMeta,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"
import { cn } from "@/lib/utils"

export function NotificationBellMenu({
  instituteId,
  timeZone,
  unreadCount,
}: {
  instituteId: string
  timeZone?: string | null
  unreadCount: number
}) {
  const router = useRouter()
  const safeTz = resolveSafeTimeZone(timeZone)

  const recentQuery = useStudentNotifications(
    instituteId,
    { read_status: "all", limit: 5, offset: 0 },
    Boolean(instituteId)
  )
  const markReadMutation = useMarkNotificationReadMutation(instituteId)
  const markAllMutation = useMarkAllReadMutation(instituteId)

  const items = recentQuery.data?.notifications ?? []

  return (
    <>
      {/* Mobile: direct link to Notification Center */}
      <Link
        href="/notifications"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 sm:hidden"
      >
        <BellIcon className="size-5" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold leading-4 text-error-foreground tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </Link>

      {/* Desktop/Tablet: compact dropdown matching top-right UI reference */}
      <div className="hidden sm:block">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={
              unreadCount > 0
                ? `Notifications (${unreadCount} unread)`
                : "Notifications"
            }
            className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <BellIcon className="size-5" aria-hidden="true" />
            {unreadCount > 0 ? (
              <span className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold leading-4 text-error-foreground tabular-nums">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            ) : null}
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-[360px] p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="text-sm font-bold text-foreground">Notifications</p>
              <button
                type="button"
                disabled={unreadCount === 0 || markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
                className="text-xs font-semibold text-primary hover:underline disabled:opacity-40"
              >
                Mark all as read
              </button>
            </div>

            {recentQuery.isLoading ? (
              <div className="space-y-2 p-4">
                <div className="h-12 animate-pulse rounded-xl bg-muted" />
                <div className="h-12 animate-pulse rounded-xl bg-muted" />
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                No notifications yet.
              </div>
            ) : (
              <ul className="max-h-80 divide-y divide-border/70 overflow-y-auto">
                {items.map((item) => {
                  const meta = getNotificationVisualMeta(item.notification_type)
                  const Icon = meta.icon
                  const isUnread = !item.read_at
                  const action = resolveNotificationActionLink(item)

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (isUnread) {
                            markReadMutation.mutate(item.id)
                          }
                          router.push(action?.href ?? "/notifications")
                        }}
                        className={cn(
                          "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle",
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
                          <Icon className="size-4.5" />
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
                              {formatNotificationShortTime(
                                item.created_at,
                                safeTz
                              )}
                            </span>
                          </div>
                          <p className="line-clamp-1 text-xs text-muted-foreground">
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
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
              >
                <span>View All Notifications</span>
                <ArrowRightIcon className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  )
}
