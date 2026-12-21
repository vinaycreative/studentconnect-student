"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Loader2Icon } from "lucide-react"

import { BrandLogo } from "@/components/common/brand-logo"
import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import { bootstrapStudentSession } from "@/features/auth/session-manager"
import { useStudentAuthStore } from "@/features/auth/store"

function ProtectedRouteInner({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { isAuthenticated, isInitializing } = useStudentAuth()
  const [bootstrapDone, setBootstrapDone] = React.useState(false)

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

    void bootstrapStudentSession({ requireCheck: true }).then((restored) => {
      if (!active) {
        return
      }
      if (!restored) {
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
      setBootstrapDone(true)
    })

    return () => {
      active = false
    }
  }, [currentPath, isAuthenticated, router])

  // Also react if an in-session 401/refresh failure clears the session
  React.useEffect(() => {
    if (!checked || isInitializing || isAuthenticated) {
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
  }, [checked, currentPath, isAuthenticated, isInitializing, router])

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
