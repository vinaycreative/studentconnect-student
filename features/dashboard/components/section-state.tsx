import type { LucideIcon } from "lucide-react"
import { AlertCircleIcon, LockIcon, RefreshCwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function DashboardSectionSkeleton({
  rows = 2,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div
      className={cn("space-y-2.5", className)}
      role="status"
      aria-label="Loading section"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 rounded-xl border border-border/60 bg-surface-subtle p-3"
        >
          <div className="size-9 shrink-0 animate-pulse rounded-xl bg-muted" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3.5 w-2/3 animate-pulse rounded-md bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded-md bg-muted" />
          </div>
          <div className="h-5 w-14 shrink-0 animate-pulse rounded-full bg-muted" />
        </div>
      ))}
    </div>
  )
}

export function DashboardSectionEmpty({
  icon: Icon,
  title,
  description,
  action,
  tone = "secondary",
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
  tone?: "primary" | "info" | "purple" | "teal" | "secondary"
}) {
  const toneClass = {
    primary: "bg-primary-soft text-primary",
    info: "bg-info-soft text-info-soft-foreground",
    purple: "bg-purple-soft text-purple-soft-foreground",
    teal: "bg-teal-soft text-teal-soft-foreground",
    secondary: "bg-muted text-muted-foreground",
  }[tone]

  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            toneClass
          )}
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      {action ? <div className="shrink-0 pl-12 sm:pl-0">{action}</div> : null}
    </div>
  )
}

export function DashboardSectionError({
  title,
  message,
  retryable = true,
  onRetry,
  isRetrying = false,
}: {
  title: string
  message: string
  retryable?: boolean
  onRetry?: () => void
  isRetrying?: boolean
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-error/20 bg-error-soft/50 px-3.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3">
        <div
          className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-error-soft text-error-soft-foreground"
          aria-hidden="true"
        >
          <AlertCircleIcon className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {message}
          </p>
        </div>
      </div>
      {retryable && onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
          className="min-h-9 shrink-0 bg-card"
        >
          <RefreshCwIcon
            className={cn("size-3.5", isRetrying && "animate-spin")}
            aria-hidden="true"
          />
          <span>Retry</span>
        </Button>
      ) : null}
    </div>
  )
}

export function DashboardSectionUnavailable({
  icon: Icon,
  title,
  description,
  reason = "pending_api",
  action,
}: {
  icon?: LucideIcon
  title: string
  description: string
  reason?: "disabled" | "pending_api"
  action?: React.ReactNode
}) {
  const ResolvedIcon = reason === "disabled" ? LockIcon : (Icon ?? LockIcon)

  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-border bg-surface-subtle px-3.5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            reason === "disabled"
              ? "bg-muted text-muted-foreground"
              : "bg-info-soft text-info-soft-foreground"
          )}
          aria-hidden="true"
        >
          <ResolvedIcon className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      {action ? <div className="shrink-0 pl-12 sm:pl-0">{action}</div> : null}
    </div>
  )
}
