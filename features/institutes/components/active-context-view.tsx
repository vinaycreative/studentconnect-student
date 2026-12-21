"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircleIcon,
  ArrowLeftRightIcon,
  Building2Icon,
  CheckCircle2Icon,
  ClockIcon,
  GraduationCapIcon,
  Loader2Icon,
  LogOutIcon,
  RefreshCwIcon,
  UserIcon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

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
import { useLogoutMutation } from "@/features/auth/hooks/use-student-auth"
import { InstituteAvatar } from "@/features/institutes/components/institute-avatar"
import { clearInstituteSelection } from "@/features/institutes/context-manager"
import { mapInstituteContextError } from "@/features/institutes/errors"
import {
  useActiveInstituteContext,
  useStudentMemberships,
} from "@/features/institutes/hooks/use-institute-context"

const ENTITLEMENT_LABELS: Record<string, string> = {
  "student_portal.enabled": "Student Portal",
  "academic.enabled": "Academics",
  "fees.enabled": "Fees & Billing",
  "website.enabled": "Institute Website",
}

export function ActiveContextView() {
  const router = useRouter()
  const logoutMutation = useLogoutMutation()
  const membershipsQuery = useStudentMemberships(true)
  const {
    activeInstituteId,
    context,
    institute,
    student,
    enrollments,
    entitlements,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useActiveInstituteContext()

  React.useEffect(() => {
    if (!activeInstituteId) {
      router.replace("/select-institute")
    }
  }, [activeInstituteId, router])

  const handleSwitchInstitute = () => {
    clearInstituteSelection({ skipAutoSelectOnce: true })
    router.replace("/select-institute")
  }

  const handleSignOut = async () => {
    await logoutMutation.mutateAsync()
    toast.success("Signed out")
    router.replace("/login")
  }

  if (!activeInstituteId || isLoading) {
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
        <span>Loading institute context...</span>
      </div>
    )
  }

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
            <Button
              type="button"
              variant="secondary"
              onClick={handleSwitchInstitute}
            >
              <ArrowLeftRightIcon className="size-4" aria-hidden="true" />
              <span>Choose Another Institute</span>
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
      </main>
    )
  }

  const totalMemberships = membershipsQuery.data?.length ?? 0
  const studentFullName = [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ")

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <InstituteAvatar
              name={institute.name}
              logoUrl={institute.branding.logo_url}
              size="sm"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                {institute.name}
              </p>
              <p className="text-xs text-muted-foreground">Student Portal</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden md:block">
              <ThemeModeSwitcher />
            </div>
            {totalMemberships > 1 ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleSwitchInstitute}
              >
                <ArrowLeftRightIcon className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Switch institute</span>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={logoutMutation.isPending}
            >
              <LogOutIcon className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex justify-end md:hidden">
          <ThemeModeSwitcher />
        </div>

        <section className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary-soft to-primary-wash/40 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-card text-primary shadow-xs dark:shadow-none">
                <UserIcon className="size-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-primary-soft-foreground">
                  Active student session
                </p>
                <h1 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {studentFullName}
                </h1>
                <p className="font-mono text-xs text-muted-foreground tabular-nums">
                  {student.student_code}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">Authenticated</Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="bg-card"
                onClick={() => void refetch()}
                disabled={isFetching}
              >
                <RefreshCwIcon
                  className={isFetching ? "size-3.5 animate-spin" : "size-3.5"}
                  aria-hidden="true"
                />
                <span>Refresh context</span>
              </Button>
            </div>
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-info-soft text-info-soft-foreground">
                  <Building2Icon className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle>Institute context</CardTitle>
                  <CardDescription>Verified membership details</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Institute</span>
                <span className="text-right font-medium text-foreground">
                  {institute.name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Timezone</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-foreground">
                  <ClockIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {institute.timezone}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Student code</span>
                <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                  {student.student_code}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-purple-soft text-purple-soft-foreground">
                  <CheckCircle2Icon className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle>Feature entitlements</CardTitle>
                  <CardDescription>
                    Enabled for this institute subscription
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {entitlements.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No portal entitlements returned for this institute.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {entitlements.map((item) => (
                    <Badge
                      key={item.feature_key}
                      variant={item.is_enabled ? "success" : "secondary"}
                      className="gap-1.5 px-3 py-1.5"
                    >
                      {item.is_enabled ? (
                        <CheckCircle2Icon className="size-3" aria-hidden="true" />
                      ) : (
                        <XCircleIcon className="size-3" aria-hidden="true" />
                      )}
                      <span>
                        {ENTITLEMENT_LABELS[item.feature_key] ?? item.feature_key}
                      </span>
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-teal-soft text-teal-soft-foreground">
                <GraduationCapIcon className="size-4" aria-hidden="true" />
              </div>
              <div>
                <CardTitle>Active enrollments ({enrollments.length})</CardTitle>
                <CardDescription>
                  Context foundation for upcoming Student Portal features
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {enrollments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active or on-hold course enrollments are currently linked to
                this profile.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {enrollments.map((enrollment) => (
                  <div
                    key={enrollment.enrollment_id}
                    className="space-y-2 rounded-xl border border-border bg-surface-subtle p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {enrollment.course?.name ?? "Course"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {enrollment.branch?.name ?? "Branch"}
                          {enrollment.enrollment_code
                            ? ` • ${enrollment.enrollment_code}`
                            : ""}
                        </p>
                      </div>
                      <Badge
                        variant={
                          enrollment.status === "active" ? "success" : "warning"
                        }
                        className="shrink-0 capitalize"
                      >
                        {enrollment.status.replace("_", " ")}
                      </Badge>
                    </div>
                    {enrollment.batches.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {enrollment.batches.map((assignment) => (
                          <Badge
                            key={assignment.assignment_id}
                            variant="info"
                            className="px-2 py-0.5 text-[11px]"
                          >
                            {assignment.batch?.name ?? "Batch"}
                            {assignment.roll_number
                              ? ` (${assignment.roll_number})`
                              : ""}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          SP-02 session and institute context are active. The full Student Portal
          shell, dashboard, and academic modules will build on this foundation.
        </p>
      </main>
    </div>
  )
}
