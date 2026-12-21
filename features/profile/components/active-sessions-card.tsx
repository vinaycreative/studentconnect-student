"use client"

import * as React from "react"
import {
  AlertCircleIcon,
  LaptopIcon,
  Loader2Icon,
  RefreshCwIcon,
  ShieldIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  useRevokeSessionMutation,
  useStudentSessionsQuery,
} from "@/features/profile/hooks/use-profile-account"
import {
  formatSessionDateTime,
  formatUserAgentSummary,
  getSessionStatus,
  mapSessionsError,
} from "@/features/profile/utils"
import { cn } from "@/lib/utils"

type ActiveSessionsCardProps = {
  currentSessionId: string | null
  timeZone: string
}

export function ActiveSessionsCard({
  currentSessionId,
  timeZone,
}: ActiveSessionsCardProps) {
  const sessionsQuery = useStudentSessionsQuery(true)
  const revokeMutation = useRevokeSessionMutation()
  const [revokingId, setRevokingId] = React.useState<string | null>(null)

  const handleRevoke = async (sessionId: string) => {
    setRevokingId(sessionId)
    try {
      await revokeMutation.mutateAsync(sessionId)
      toast.success("Session revoked")
    } catch {
      toast.error("Could not revoke session", {
        description: "Please try again.",
      })
    } finally {
      setRevokingId(null)
    }
  }

  const sessions = sessionsQuery.data ?? []
  const visibleSessions = sessions.slice(0, 6)
  const errorInfo = sessionsQuery.isError
    ? mapSessionsError(sessionsQuery.error)
    : null

  return (
    <Card aria-labelledby="active-sessions-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info-soft-foreground"
            aria-hidden="true"
          >
            <ShieldIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="active-sessions-title">Active Sessions</CardTitle>
            <CardDescription className="text-xs">
              Shared across all linked institutes
            </CardDescription>
          </div>
        </div>
        <CardAction>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void sessionsQuery.refetch()}
            disabled={sessionsQuery.isFetching}
            className="min-h-9 px-2 text-xs"
            aria-label="Refresh sessions"
          >
            <RefreshCwIcon
              className={cn(
                "size-3.5",
                sessionsQuery.isFetching && "animate-spin"
              )}
              aria-hidden="true"
            />
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-2.5">
        {sessionsQuery.isLoading ? (
          <div className="space-y-2" role="status" aria-label="Loading sessions">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-surface-subtle p-3"
              >
                <div className="size-8 animate-pulse rounded-lg bg-muted" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : errorInfo ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-2.5 rounded-xl border border-error/20 bg-error-soft/50 p-3.5 text-xs"
          >
            <div className="flex items-start gap-2">
              <AlertCircleIcon
                className="mt-0.5 size-4 shrink-0 text-error-soft-foreground"
                aria-hidden="true"
              />
              <p className="text-foreground">{errorInfo.message}</p>
            </div>
            {errorInfo.retryable ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="bg-card"
                onClick={() => void sessionsQuery.refetch()}
              >
                Retry
              </Button>
            ) : null}
          </div>
        ) : visibleSessions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-4 text-xs text-muted-foreground">
            No session history returned for this account.
          </p>
        ) : (
          <>
            <ul className="space-y-2">
              {visibleSessions.map((item) => {
                const status = getSessionStatus(item, currentSessionId)
                const deviceLabel = formatUserAgentSummary(item.user_agent)
                const lastActivity = formatSessionDateTime(
                  item.last_used_at ?? item.created_at,
                  timeZone
                )
                const isPending = revokingId === item.id

                return (
                  <li
                    key={item.id}
                    className={cn(
                      "flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between",
                      status === "current"
                        ? "border-primary/25 bg-primary-soft/35"
                        : "border-border bg-surface-subtle"
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div
                        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-card text-muted-foreground"
                        aria-hidden="true"
                      >
                        <LaptopIcon className="size-4" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {deviceLabel}
                          </p>
                          <Badge
                            variant={
                              status === "current"
                                ? "success"
                                : status === "active"
                                  ? "info"
                                  : status === "revoked"
                                    ? "error"
                                    : "secondary"
                            }
                            className="px-2 py-0.5 text-[10px] capitalize"
                          >
                            {status}
                          </Badge>
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                          {[lastActivity, item.ip_address]
                            .filter(Boolean)
                            .join(" • ") || "Session details"}
                        </p>
                      </div>
                    </div>

                    {status === "active" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending || revokeMutation.isPending}
                        onClick={() => void handleRevoke(item.id)}
                        className="min-h-9 shrink-0 bg-card text-xs"
                      >
                        {isPending ? (
                          <Loader2Icon
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span>Revoke</span>
                      </Button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
            {sessions.length > visibleSessions.length ? (
              <p className="text-[11px] text-muted-foreground tabular-nums">
                Showing most recent {visibleSessions.length} of{" "}
                {sessions.length} sessions.
              </p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}
