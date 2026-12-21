"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  AlertCircleIcon,
  ArrowRightIcon,
  Building2Icon,
  Loader2Icon,
  LogOutIcon,
  RefreshCwIcon,
  ShieldAlertIcon,
} from "lucide-react"
import { toast } from "sonner"

import { BrandLogo } from "@/components/common/brand-logo"
import { BrandWave } from "@/components/common/brand-wave"
import { ThemeModeSwitcher } from "@/components/common/theme-mode-switcher"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getSafeNextPath } from "@/features/auth/errors"
import {
  useLogoutMutation,
  useStudentAuth,
  useStudentMeQuery,
} from "@/features/auth/hooks/use-student-auth"
import { InstituteAvatar } from "@/features/institutes/components/institute-avatar"
import { resetInstituteBranding } from "@/features/institutes/branding"
import { selectInstitute } from "@/features/institutes/context-manager"
import {
  getMembershipRestrictionDescription,
  getMembershipRestrictionLabel,
  mapInstituteContextError,
} from "@/features/institutes/errors"
import { useStudentMemberships } from "@/features/institutes/hooks/use-institute-context"
import {
  readLastInstitutePreference,
  useInstituteStore,
} from "@/features/institutes/store"
import type { StudentInstituteMembership } from "@/features/institutes/types"
import { cn } from "@/lib/utils"

export function InstituteSelectionView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { authId, account } = useStudentAuth()
  const meQuery = useStudentMeQuery(true)
  const membershipsQuery = useStudentMemberships(true)
  const logoutMutation = useLogoutMutation()
  const skipAutoSelectOnce = useInstituteStore(
    (state) => state.skipAutoSelectOnce
  )

  const targetPath = React.useMemo(() => {
    const safe = getSafeNextPath(searchParams.get("next"), "/home")
    return safe.startsWith("/select-institute") || safe === "/portal"
      ? "/home"
      : safe
  }, [searchParams])

  const [selectingId, setSelectingId] = React.useState<string | null>(null)
  const [contextError, setContextError] = React.useState<{
    instituteName?: string | null
    title: string
    message: string
    retryable: boolean
    instituteId?: string
  } | null>(null)
  const autoSelectAttemptedRef = React.useRef(false)

  // Ensure default portal branding while choosing an institute
  React.useEffect(() => {
    resetInstituteBranding()
  }, [])

  const memberships = React.useMemo(
    () => membershipsQuery.data ?? [],
    [membershipsQuery.data]
  )
  const eligibleMemberships = React.useMemo(
    () => memberships.filter((item) => item.portal_access_eligible),
    [memberships]
  )
  const unavailableMemberships = React.useMemo(
    () => memberships.filter((item) => !item.portal_access_eligible),
    [memberships]
  )

  const lastPreferredId = React.useMemo(
    () => readLastInstitutePreference(authId),
    [authId]
  )

  const handleSelectInstitute = React.useCallback(
    async (membership: StudentInstituteMembership) => {
      setContextError(null)
      setSelectingId(membership.institute_id)

      const result = await selectInstitute(membership.institute_id)

      if (result.ok) {
        router.replace(targetPath)
        return
      }

      if (result.canceled) {
        setSelectingId(null)
        return
      }

      const mapped = mapInstituteContextError(result.error)
      setContextError({
        instituteId: membership.institute_id,
        instituteName: membership.institute_name,
        title: mapped.title,
        message: mapped.message,
        retryable: mapped.retryable,
      })
      setSelectingId(null)
    },
    [router, targetPath]
  )

  // Automatically select when exactly one eligible membership exists
  React.useEffect(() => {
    if (
      membershipsQuery.isLoading ||
      membershipsQuery.isError ||
      skipAutoSelectOnce ||
      autoSelectAttemptedRef.current ||
      eligibleMemberships.length !== 1
    ) {
      return
    }

    const membership = eligibleMemberships[0]
    autoSelectAttemptedRef.current = true
    let active = true

    void selectInstitute(membership.institute_id).then((result) => {
      if (!active) {
        return
      }
      if (result.ok) {
        router.replace(targetPath)
        return
      }
      if (result.canceled) {
        return
      }
      const mapped = mapInstituteContextError(result.error)
      setContextError({
        instituteId: membership.institute_id,
        instituteName: membership.institute_name,
        title: mapped.title,
        message: mapped.message,
        retryable: mapped.retryable,
      })
    })

    return () => {
      active = false
    }
  }, [
    eligibleMemberships,
    membershipsQuery.isError,
    membershipsQuery.isLoading,
    router,
    skipAutoSelectOnce,
    targetPath,
  ])

  const handleSignOut = async () => {
    await logoutMutation.mutateAsync()
    toast.success("Signed out")
    router.replace("/login")
  }

  const handleRefresh = async () => {
    setContextError(null)
    autoSelectAttemptedRef.current = false
    await Promise.all([meQuery.refetch(), membershipsQuery.refetch()])
  }

  const displayName = React.useMemo(() => {
    const firstProfile = meQuery.data?.memberships[0]
    if (!firstProfile) {
      return account?.login_code ?? null
    }
    return [firstProfile.first_name, firstProfile.last_name]
      .filter(Boolean)
      .join(" ")
  }, [account?.login_code, meQuery.data?.memberships])

  const isAutoSelecting =
    eligibleMemberships.length === 1 &&
    !skipAutoSelectOnce &&
    !contextError &&
    !membershipsQuery.isLoading &&
    !membershipsQuery.isError

  const isLoading =
    membershipsQuery.isLoading || meQuery.isLoading || isAutoSelecting

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background">
      <header className="relative z-20 mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-6 sm:pt-5">
        <BrandLogo size="sm" />
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <ThemeModeSwitcher />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            disabled={logoutMutation.isPending}
          >
            <LogOutIcon className="size-4" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </header>

      <div className="relative z-20 flex justify-end px-4 pt-1 sm:hidden">
        <ThemeModeSwitcher />
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 pt-6 pb-28 sm:px-6 sm:pb-36">
        <div className="space-y-6">
          <div className="space-y-1.5 text-center sm:text-left">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Choose your institute
            </h1>
            <p className="text-sm text-muted-foreground">
              {displayName
                ? `Welcome, ${displayName}. Select an institute to continue to your Student Portal.`
                : "Select an eligible institute membership to continue."}
            </p>
          </div>

          {contextError ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-2xl border border-error/25 bg-error-soft p-4 text-sm text-error-soft-foreground sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertCircleIcon
                  className="mt-0.5 size-5 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {contextError.title}
                    {contextError.instituteName
                      ? ` — ${contextError.instituteName}`
                      : ""}
                  </p>
                  <p className="text-error-soft-foreground/90">
                    {contextError.message}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {contextError.retryable && contextError.instituteId ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-error/30 bg-card text-foreground"
                    onClick={() => {
                      const target = memberships.find(
                        (item) => item.institute_id === contextError.instituteId
                      )
                      if (target) {
                        void handleSelectInstitute(target)
                      }
                    }}
                  >
                    <RefreshCwIcon className="size-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {isLoading ? (
            <Card>
              <CardContent className="space-y-4 py-8">
                <div
                  className="flex items-center justify-center gap-2.5 text-sm text-muted-foreground"
                  role="status"
                  aria-live="polite"
                >
                  <Loader2Icon
                    className="size-4 animate-spin text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {isAutoSelecting
                      ? "Loading your institute workspace..."
                      : "Loading your institute memberships..."}
                  </span>
                </div>
                <div className="space-y-3" aria-hidden="true">
                  <div className="h-20 animate-pulse rounded-xl bg-muted" />
                  <div className="h-20 animate-pulse rounded-xl bg-muted" />
                </div>
              </CardContent>
            </Card>
          ) : membershipsQuery.isError || meQuery.isError ? (
            <Card>
              <CardHeader className="items-center text-center">
                <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-error-soft text-error-soft-foreground">
                  <AlertCircleIcon className="size-6" aria-hidden="true" />
                </div>
                <CardTitle>Could not load memberships</CardTitle>
                <CardDescription>
                  {
                    mapInstituteContextError(
                      membershipsQuery.error ?? meQuery.error
                    ).message
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col justify-center gap-2.5 pb-6 sm:flex-row">
                <Button type="button" onClick={handleRefresh}>
                  <RefreshCwIcon className="size-4" aria-hidden="true" />
                  <span>Try Again</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSignOut}
                  disabled={logoutMutation.isPending}
                >
                  <LogOutIcon className="size-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </Button>
              </CardContent>
            </Card>
          ) : memberships.length === 0 ? (
            <Card>
              <CardHeader className="items-center text-center">
                <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
                  <Building2Icon className="size-6" aria-hidden="true" />
                </div>
                <CardTitle>No institute memberships found</CardTitle>
                <CardDescription>
                  Your student account is not currently linked to any active
                  institute. Contact your institute administrator for access.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col justify-center gap-2.5 pb-6 sm:flex-row">
                <Button type="button" variant="secondary" onClick={handleRefresh}>
                  <RefreshCwIcon className="size-4" aria-hidden="true" />
                  <span>Refresh</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSignOut}
                  disabled={logoutMutation.isPending}
                >
                  <LogOutIcon className="size-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {eligibleMemberships.length > 0 ? (
                <section aria-labelledby="eligible-institutes-heading" className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2
                      id="eligible-institutes-heading"
                      className="text-sm font-semibold text-foreground"
                    >
                      Available institutes ({eligibleMemberships.length})
                    </h2>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRefresh}
                      disabled={membershipsQuery.isFetching}
                    >
                      <RefreshCwIcon
                        className={cn(
                          "size-3.5",
                          membershipsQuery.isFetching && "animate-spin"
                        )}
                        aria-hidden="true"
                      />
                      <span>Refresh</span>
                    </Button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {eligibleMemberships.map((membership) => {
                      const isSelecting =
                        selectingId === membership.institute_id
                      const isLastUsed =
                        lastPreferredId === membership.institute_id
                      return (
                        <button
                          key={membership.student_id}
                          type="button"
                          disabled={Boolean(selectingId)}
                          onClick={() => void handleSelectInstitute(membership)}
                          className={cn(
                            "group flex min-h-24 w-full items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left shadow-xs transition-all outline-none hover:border-primary/50 hover:bg-primary-soft/40 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-65 dark:shadow-none",
                            isLastUsed && "border-primary/35"
                          )}
                        >
                          <InstituteAvatar
                            name={membership.institute_name}
                            logoUrl={membership.logo_url}
                            size="md"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-base font-semibold text-foreground">
                                {membership.institute_name ?? "Unnamed Institute"}
                              </p>
                              {isLastUsed ? (
                                <Badge variant="default" className="px-2 py-0.5 text-[11px]">
                                  Last used
                                </Badge>
                              ) : null}
                            </div>
                            <p className="font-mono text-xs text-muted-foreground tabular-nums">
                              {membership.student_code}
                            </p>
                            <Badge variant="success" className="px-2 py-0.5 text-[11px]">
                              Active
                            </Badge>
                          </div>
                          <div className="shrink-0 text-primary">
                            {isSelecting ? (
                              <Loader2Icon
                                className="size-5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <ArrowRightIcon
                                className="size-5 transition-transform group-hover:translate-x-0.5"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </section>
              ) : (
                <Card>
                  <CardHeader className="items-center text-center">
                    <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-warning-soft text-warning-soft-foreground">
                      <ShieldAlertIcon className="size-6" aria-hidden="true" />
                    </div>
                    <CardTitle>No eligible institutes available</CardTitle>
                    <CardDescription>
                      None of your linked institute memberships currently have
                      active Student Portal access. Contact your institute
                      administration for help.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col justify-center gap-2.5 pb-6 sm:flex-row">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleRefresh}
                    >
                      <RefreshCwIcon className="size-4" aria-hidden="true" />
                      <span>Check Again</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSignOut}
                      disabled={logoutMutation.isPending}
                    >
                      <LogOutIcon className="size-4" aria-hidden="true" />
                      <span>Sign Out</span>
                    </Button>
                  </CardContent>
                </Card>
              )}

              {unavailableMemberships.length > 0 ? (
                <section
                  aria-labelledby="unavailable-institutes-heading"
                  className="space-y-3"
                >
                  <h2
                    id="unavailable-institutes-heading"
                    className="text-sm font-semibold text-muted-foreground"
                  >
                    Unavailable or restricted ({unavailableMemberships.length})
                  </h2>
                  <div className="space-y-2.5">
                    {unavailableMemberships.map((membership) => {
                      const statusLabel = getMembershipRestrictionLabel(
                        membership.membership_status
                      )
                      const description = getMembershipRestrictionDescription(
                        membership.membership_status
                      )
                      return (
                        <div
                          key={membership.student_id}
                          className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-subtle p-4 opacity-85 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-start gap-3.5">
                            <InstituteAvatar
                              name={membership.institute_name}
                              logoUrl={membership.logo_url}
                              size="sm"
                              className="opacity-75"
                            />
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-foreground">
                                  {membership.institute_name ??
                                    "Unnamed Institute"}
                                </p>
                                <Badge
                                  variant={
                                    membership.membership_status === "active"
                                      ? "warning"
                                      : "error"
                                  }
                                  className="px-2 py-0.5 text-[11px]"
                                >
                                  {statusLabel}
                                </Badge>
                              </div>
                              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                {membership.student_code}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {description}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </main>

      <BrandWave className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-28 sm:h-36" />
    </div>
  )
}
