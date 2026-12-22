"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { AlertCircleIcon, Loader2Icon, RefreshCwIcon } from "lucide-react"

import { BrandLogo } from "@/components/common/brand-logo"
import { Button, buttonVariants } from "@/components/ui/button"
import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import { bootstrapStudentSession } from "@/features/auth/session-manager"
import { useStudentAuthStore } from "@/features/auth/store"
import type { HttpError } from "@/lib/http"

function ProtectedRouteInner({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { isAuthenticated, isInitializing } = useStudentAuth()
  const [bootstrapDone, setBootstrapDone] = React.useState(false)
  const [bootstrapError, setBootstrapError] = React.useState<HttpError | null>(
    null
  )
  const [retryCount, setRetryCount] = React.useState(0)

  const currentPath = React.useMemo(() => {
    const query = searchParams.toString()
    return query ? `${pathname}?${query}` : pathname
  }, [pathname, searchParams])

  const checked = isAuthenticated || bootstrapDone

  React.useEffect(() => {
    if (isAuthenticated) {
      return
    }

    let active = true

    void bootstrapStudentSession({ requireCheck: true }).then((result) => {
      if (!active) {
        return
      }
      if (result.status === "error") {
        setBootstrapError(result.error)
        return
      }
      if (result.status === "unauthenticated") {
        const reason = useStudentAuthStore.getState().sessionEndReason
        const params = new URLSearchParams()
        if (currentPath && currentPath !== "/login") {
          params.set("next", currentPath)
        }
        if (reason && reason !== "logout") {
          params.set("reason", reason)
        }
        const suffix = params.toString() ? `?${params.toString()}` : ""
        router.replace(`/login${suffix}`)
        return
      }
      setBootstrapError(null)
      setBootstrapDone(true)
    })

    return () => {
      active = false
    }
  }, [currentPath, isAuthenticated, retryCount, router])

  // Also react if an in-session 401/refresh failure clears the session
  React.useEffect(() => {
    if (!checked || isInitializing || isAuthenticated || bootstrapError) {
      return
    }
    const reason = useStudentAuthStore.getState().sessionEndReason
    const params = new URLSearchParams()
    if (reason && reason !== "logout") {
      params.set("reason", reason)
      if (currentPath && currentPath !== "/login") {
        params.set("next", currentPath)
      }
    }
    const suffix = params.toString() ? `?${params.toString()}` : ""
    router.replace(`/login${suffix}`)
  }, [bootstrapError, checked, currentPath, isAuthenticated, isInitializing, router])

  if (!isAuthenticated && bootstrapError) {
    const isRateLimited = bootstrapError.status === 429
    const loginParams = new URLSearchParams({ manual: "1" })
    if (currentPath && currentPath !== "/login") {
      loginParams.set("next", currentPath)
    }

    return (
      <div
        className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-4"
        role="alert"
      >
        <BrandLogo size="md" layout="stacked" />
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-center shadow-xs dark:shadow-none">
          <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground">
            <AlertCircleIcon className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-base font-semibold text-foreground">
            {isRateLimited
              ? "Too many session requests"
              : "Unable to verify your session"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isRateLimited
              ? "Your session was not signed out. Please wait a moment before trying again, or sign in manually."
              : "A temporary connection issue prevented restoring your session. Please try again."}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              type="button"
              onClick={() => {
                setBootstrapError(null)
                setRetryCount((count) => count + 1)
              }}
            >
              <RefreshCwIcon className="size-4" aria-hidden="true" />
              Try Again
            </Button>
            <Link
              href={`/login?${loginParams.toString()}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!checked || !isAuthenticated) {
    return (
      <div
        className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-4"
        role="status"
        aria-live="polite"
      >
        <BrandLogo size="md" layout="stacked" />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon
            className="size-4 animate-spin text-primary"
            aria-hidden="true"
          />
          <span>Restoring your session...</span>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense
      fallback={
        <div
          className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-4"
          role="status"
          aria-live="polite"
        >
          <BrandLogo size="md" layout="stacked" />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon
              className="size-4 animate-spin text-primary"
              aria-hidden="true"
            />
            <span>Loading...</span>
          </div>
        </div>
      }
    >
      <ProtectedRouteInner>{children}</ProtectedRouteInner>
    </React.Suspense>
  )
}
