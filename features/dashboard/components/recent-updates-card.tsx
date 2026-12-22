"use client"

import Link from "next/link"
import { BellIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import type { DashboardNotifications } from "@/features/dashboard/types"
import {
  formatInstituteDateTime,
  getNotificationTypeMeta,
  mapDashboardSectionError,
} from "@/features/dashboard/utils"
import { cn } from "@/lib/utils"

type RecentUpdatesCardProps = {
  timeZone: string
  instituteName: string
  notifications: {
    data?: DashboardNotifications
    isLoading: boolean
    isError: boolean
    error: unknown
    isFetching: boolean
    refetch: () => void
  }
}

export function RecentUpdatesCard({
  timeZone,
  instituteName,
  notifications,
}: RecentUpdatesCardProps) {
  const mappedError = notifications.isError
    ? mapDashboardSectionError(notifications.error)
    : null
  const items = notifications.data?.recent ?? []
  const unreadCount = notifications.data?.unread_count ?? 0

  return (
    <Card
      id="notifications"
      role="region"
      className="scroll-mt-20"
      aria-labelledby="recent-updates-title"
    >
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info-soft-foreground"
            aria-hidden="true"
          >
            <BellIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="recent-updates-title">Notifications</CardTitle>
            <CardDescription className="truncate text-xs">
              Recent updates for {instituteName}
            </CardDescription>
          </div>
        </div>
        <CardAction className="flex items-center gap-2">
          {unreadCount > 0 ? (
            <Badge variant="default" className="tabular-nums">
              {unreadCount} unread
            </Badge>
          ) : null}
          <Link
            href="/notifications"
            className="text-xs font-semibold text-primary hover:underline"
          >
            View All
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-2.5">
        {notifications.isLoading ? (
          <DashboardSectionSkeleton rows={3} />
        ) : mappedError ? (
          <DashboardSectionError
            title={mappedError.title}
            message={mappedError.message}
            retryable={mappedError.retryable}
            onRetry={notifications.refetch}
            isRetrying={notifications.isFetching}
          />
        ) : items.length === 0 ? (
          <DashboardSectionEmpty
            icon={BellIcon}
            tone="info"
            title="No recent notifications"
            description="Alerts for this institute will appear here as they arrive."
          />
        ) : (
          <ul className="space-y-2">
            {items.map((item) => {
              const typeMeta = getNotificationTypeMeta(item.notification_type)
              const timestamp = formatInstituteDateTime(
                item.created_at,
                timeZone
              )
              const isUnread = !item.read_at

              return (
                <li key={item.id}>
                  <Link
                    href="/notifications"
                    className={cn(
                      "block space-y-1 rounded-xl border p-3 transition-colors hover:border-primary/35",
                      isUnread
                        ? "border-primary/20 bg-primary-soft/40"
                        : "border-border bg-surface-subtle"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {isUnread ? (
                          <span
                            className="size-2 shrink-0 rounded-full bg-primary"
                            aria-label="Unread"
                          />
                        ) : null}
                        <Badge
                          variant={typeMeta.variant}
                          className="px-2 py-0.5 text-[10px]"
                        >
                          {typeMeta.label}
                        </Badge>
                      </div>
                      {timestamp ? (
                        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                          {timestamp}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs font-semibold leading-snug text-foreground">
                      {item.title}
                    </p>
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {item.message}
                    </p>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
