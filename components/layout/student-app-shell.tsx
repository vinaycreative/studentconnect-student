"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  AlertCircleIcon,
  ArrowLeftRightIcon,
  Loader2Icon,
  LockIcon,
  LogOutIcon,
  RefreshCwIcon,
} from "lucide-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

import { getActiveNavItem, getVisibleNavItems } from "@/config/navigation"
import { AppHeader } from "@/components/layout/app-header"
import { BottomNav } from "@/components/layout/bottom-nav"
import { SidebarNav } from "@/components/layout/sidebar-nav"
import { useNotificationUnreadCount } from "@/features/notifications/hooks/use-notifications"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  useLogoutMutation,
  useStudentAuth,
} from "@/features/auth/hooks/use-student-auth"
import {
  LIMITED_ACCESS_NOTICE_DESCRIPTION,
  LIMITED_ACCESS_NOTICE_TITLE,
} from "@/features/institutes/access"
import { applyInstituteBranding } from "@/features/institutes/branding"
import {
  clearInstituteSelection,
  selectInstitute,
} from "@/features/institutes/context-manager"
import { mapInstituteContextError } from "@/features/institutes/errors"
import {
  useActiveInstituteContext,
  useStudentMemberships,
} from "@/features/institutes/hooks/use-institute-context"
import {
  readLastInstitutePreference,
  useInstituteStore,
} from "@/features/institutes/store"

function StudentAppShellInner({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { resolvedTheme } = useTheme()
  const { authId, account } = useStudentAuth()
  const logoutMutation = useLogoutMutation()
  const membershipsQuery = useStudentMemberships(true)
  const skipAutoSelectOnce = useInstituteStore(
    (state) => state.skipAutoSelectOnce
  )
  const {
    activeInstituteId,
    isTransitioning,
    context,
    institute,
    student,
    isLoading,
    isError,
    error,
    refetch,
    hasEntitlement,
  } = useActiveInstituteContext()

  const [switchingInstituteId, setSwitchingInstituteId] = React.useState<string | null>(
    null
  )
  const restoreAttemptedRef = React.useRef(false)

  const currentPath = React.useMemo(() => {
    const query = searchParams.toString()
    return query ? `${pathname}?${query}` : pathname
  }, [pathname, searchParams])

  const isExamAttemptRoute =
    /^\/exams\/[^/]+\/attempt(?:\/|$)/.test(pathname) ||
    /^\/exams\/practice\/[^/]+\/attempts\/[^/]+(?:\/)?$/.test(pathname)

  // Re-apply institute branding whenever branding payload or Light/Dark mode changes.
  React.useEffect(() => {
    if (institute?.branding) {
      applyInstituteBranding(institute.branding)
    }
  }, [institute?.branding, resolvedTheme])

  // Restore last active institute on direct URL refresh (validating fresh with backend),
  // or redirect to /select-institute while preserving the destination path.
  React.useEffect(() => {
    if (activeInstituteId || isTransitioning || switchingInstituteId) {
      return
    }
    if (restoreAttemptedRef.current) {
      return
    }

    const lastPreferredId = skipAutoSelectOnce
      ? null
      : readLastInstitutePreference(authId)

    const redirectToSelect = () => {
      const nextParam =
        currentPath && currentPath !== "/select-institute"
          ? `?next=${encodeURIComponent(currentPath)}`
          : ""
      router.replace(`/select-institute${nextParam}`)
    }

    if (!lastPreferredId) {
      restoreAttemptedRef.current = true
      redirectToSelect()
      return
    }

    restoreAttemptedRef.current = true
    let active = true

    void selectInstitute(lastPreferredId).then((result) => {
      if (!active) {
        return
      }
      if (!result.ok && !result.canceled) {
        redirectToSelect()
      }
    })

    return () => {
      active = false
    }
  }, [
    activeInstituteId,
    authId,
    currentPath,
    isTransitioning,
    router,
    skipAutoSelectOnce,
    switchingInstituteId,
  ])

  const eligibleMemberships = React.useMemo(
    () =>
      (membershipsQuery.data ?? []).filter(
        (membership) => membership.portal_access_eligible
      ),
    [membershipsQuery.data]
  )
  const hasAlternativeInstitute = React.useMemo(
    () =>
      eligibleMemberships.some(
        (membership) => membership.institute_id !== activeInstituteId
      ),
    [eligibleMemberships, activeInstituteId]
  )

  const visibleNavItems = React.useMemo(
    () => getVisibleNavItems(hasEntitlement),
    [hasEntitlement]
  )

  const unreadCountQuery = useNotificationUnreadCount(
    activeInstituteId,
    Boolean(activeInstituteId) &&
      !isTransitioning &&
      Boolean(context) &&
      !isExamAttemptRoute
  )
  const unreadNotificationCount = unreadCountQuery.data?.unread_count
  const unreadNotificationCountLoading = unreadCountQuery.isLoading
  const unreadNotificationCountError = unreadCountQuery.isError

  const handleViewAllInstitutes = React.useCallback(() => {
    clearInstituteSelection({ skipAutoSelectOnce: true })
    router.replace("/select-institute")
  }, [router])

  const handleSwitchInstitute = React.useCallback(
    async (targetInstituteId: string) => {
      if (targetInstituteId === activeInstituteId || isTransitioning) {
        return
      }

      setSwitchingInstituteId(targetInstituteId)
      const result = await selectInstitute(targetInstituteId)
      setSwitchingInstituteId(null)

      if (!result.ok) {
        if (result.canceled) {
          return
        }
        const mapped = mapInstituteContextError(result.error)
        toast.error(mapped.title, { description: mapped.message })
        router.replace("/select-institute")
        return
      }

      toast.success(`Switched to ${result.context.institute.name}`)

      // Ensure the student isn't stranded on a section disabled for the new institute.
      const isFeesRoute =
        pathname === "/fees" || pathname.startsWith("/fees/")
      if (isFeesRoute) {
        const feesStillEnabled = result.context.entitlements.some(
          (item) => item.feature_key === "fees.enabled" && item.is_enabled
        )
        if (!feesStillEnabled) {
          toast.info(
            `Fees & Billing is not enabled for ${result.context.institute.name}.`
          )
          router.replace("/home")
        }
      } else {
        const activeItem = getActiveNavItem(pathname)
        if (activeItem?.requiredEntitlement) {
          const stillEntitled = result.context.entitlements.some(
            (item) =>
              item.feature_key === activeItem.requiredEntitlement &&
              item.is_enabled
          )
          if (!stillEntitled) {
            toast.info(
              `${activeItem.label} is not enabled for ${result.context.institute.name}.`
            )
            router.replace("/home")
          }
        }
      }
    },
    [activeInstituteId, isTransitioning, pathname, router]
  )

  const handleLogout = React.useCallback(async () => {
    await logoutMutation.mutateAsync()
    toast.success("Signed out")
    router.replace("/login")
  }, [logoutMutation, router])

  // Initial context / institute restoration loading state
  if (
    (!activeInstituteId && !isTransitioning) ||
    (!context && (isLoading || isTransitioning))
  ) {
    return (
      <div
        className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-4 text-sm text-muted-foreground"
        role="status"
        aria-live="polite"
      >
        <Loader2Icon
          className="size-5 animate-spin text-primary"
          aria-hidden="true"
        />
        <span>
          {isTransitioning
            ? "Switching institute..."
            : "Loading your workspace..."}
        </span>
      </div>
    )
  }

  // Context error recovery state (no stale workspace shown)
  if (isError || !context || !institute || !student) {
    const mapped = mapInstituteContextError(error)
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
        <Card className="w-full max-w-md">
          <CardHeader className="items-center text-center">
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-error-soft text-error-soft-foreground">
              <AlertCircleIcon className="size-6" aria-hidden="true" />
            </div>
            <CardTitle>{mapped.title}</CardTitle>
            <CardDescription>{mapped.message}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5 pb-6">
            {mapped.retryable ? (
              <Button type="button" onClick={() => void refetch()}>
                <RefreshCwIcon className="size-4" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            ) : null}
            {hasAlternativeInstitute ? (
              <Button
                type="button"
                variant="secondary"
                onClick={handleViewAllInstitutes}
              >
                <ArrowLeftRightIcon className="size-4" aria-hidden="true" />
                <span>Choose Another Institute</span>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
            >
              <LogOutIcon className="size-4" aria-hidden="true" />
              <span>Sign Out</span>
            </Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  if (isExamAttemptRoute) {
    return (
      <div className="min-h-dvh bg-background">
        <div key={institute.id} className="min-h-dvh w-full">
          {isTransitioning ? (
            <div
              className="flex min-h-dvh items-center justify-center gap-2.5 text-sm text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              <Loader2Icon
                className="size-4 animate-spin text-primary"
                aria-hidden="true"
              />
              <span>Switching institute...</span>
            </div>
          ) : (
            <>
              {context.access_mode === "read_only" ? (
                <ReadOnlyAccessNotice />
              ) : null}
              {children}
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>

      <SidebarNav
        institute={institute}
        student={student}
        account={account}
        eligibleMemberships={eligibleMemberships}
        isTransitioning={isTransitioning}
        switchingInstituteId={switchingInstituteId}
        isLoggingOut={logoutMutation.isPending}
        unreadNotificationCount={unreadNotificationCount ?? 0}
        hasEntitlement={hasEntitlement}
        onSwitchInstitute={(id) => void handleSwitchInstitute(id)}
        onViewAllInstitutes={handleViewAllInstitutes}
        onLogout={() => void handleLogout()}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          institute={institute}
          student={student}
          account={account}
          eligibleMemberships={eligibleMemberships}
          isTransitioning={isTransitioning}
          switchingInstituteId={switchingInstituteId}
          isLoggingOut={logoutMutation.isPending}
          unreadNotificationCount={unreadNotificationCount}
          unreadNotificationCountLoading={unreadNotificationCountLoading}
          unreadNotificationCountError={unreadNotificationCountError}
          onSwitchInstitute={(id) => void handleSwitchInstitute(id)}
          onViewAllInstitutes={handleViewAllInstitutes}
          onLogout={() => void handleLogout()}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] outline-none sm:px-6 sm:pt-6 lg:px-8 lg:pb-8"
        >
          {!isTransitioning && context.access_mode === "read_only" ? (
            <ReadOnlyAccessNotice />
          ) : null}
          {/* Keyed by institute ID so switching remounts module subtrees and prevents stale local state */}
          <div key={institute.id} className="w-full">
            {isTransitioning ? (
              <div
                className="flex min-h-48 items-center justify-center gap-2.5 text-sm text-muted-foreground"
                role="status"
                aria-live="polite"
              >
                <Loader2Icon
                  className="size-4 animate-spin text-primary"
                  aria-hidden="true"
                />
                <span>Switching institute...</span>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      <BottomNav items={visibleNavItems} />
    </div>
  )
}

function ReadOnlyAccessNotice() {
  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-2.5 text-warning-soft-foreground sm:mb-5"
    >
      <LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p className="text-xs leading-relaxed sm:text-sm">
        <span className="font-semibold">{LIMITED_ACCESS_NOTICE_TITLE}</span>
        <span>{` — ${LIMITED_ACCESS_NOTICE_DESCRIPTION}`}</span>
      </p>
    </div>
  )
}

export function StudentAppShell({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense
      fallback={
        <div
          className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-4 text-sm text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          <Loader2Icon
            className="size-5 animate-spin text-primary"
            aria-hidden="true"
          />
          <span>Loading...</span>
        </div>
      }
    >
      <StudentAppShellInner>{children}</StudentAppShellInner>
    </React.Suspense>
  )
}
