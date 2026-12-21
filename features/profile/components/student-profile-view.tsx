"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRightIcon, WalletIcon } from "lucide-react"
import { toast } from "sonner"

import {
  useLogoutMutation,
  useStudentAuth,
} from "@/features/auth/hooks/use-student-auth"
import { clearInstituteSelection } from "@/features/institutes/context-manager"
import {
  useActiveInstituteContext,
  useStudentMemberships,
} from "@/features/institutes/hooks/use-institute-context"
import { AcademicInfoCard } from "@/features/profile/components/academic-info-card"
import { AccountPreferencesCard } from "@/features/profile/components/account-preferences-card"
import { ActiveSessionsCard } from "@/features/profile/components/active-sessions-card"
import { ChangePasswordCard } from "@/features/profile/components/change-password-card"
import { DigitalIdCardSection } from "@/features/profile/components/digital-id-card-section"
import { PersonalDetailsCard } from "@/features/profile/components/personal-details-card"
import { ProfileHeaderCard } from "@/features/profile/components/profile-header-card"
import {
  useStudentIdCardQuery,
  useStudentProfileQuery,
} from "@/features/profile/hooks/use-profile-account"

export function StudentProfileView() {
  const router = useRouter()
  const { account, session } = useStudentAuth()
  const logoutMutation = useLogoutMutation()
  const membershipsQuery = useStudentMemberships(true)
  const {
    activeInstituteId,
    isTransitioning,
    institute,
    student,
    enrollments,
    hasEntitlement,
  } = useActiveInstituteContext()
  const feesEnabled = hasEntitlement("fees.enabled")

  const canQueryInstitute = Boolean(
    activeInstituteId && institute && student && !isTransitioning
  )
  const profileQuery = useStudentProfileQuery(
    activeInstituteId,
    canQueryInstitute
  )
  const idCardQuery = useStudentIdCardQuery(
    activeInstituteId,
    canQueryInstitute
  )

  const eligibleMemberships = React.useMemo(
    () =>
      (membershipsQuery.data ?? []).filter(
        (membership) => membership.portal_access_eligible
      ),
    [membershipsQuery.data]
  )

  const handleSwitchInstitute = React.useCallback(() => {
    clearInstituteSelection({ skipAutoSelectOnce: true })
    router.replace("/select-institute")
  }, [router])

  const handleLogout = React.useCallback(async () => {
    await logoutMutation.mutateAsync()
    toast.success("Signed out")
    router.replace("/login")
  }, [logoutMutation, router])

  if (!institute || !student || isTransitioning) {
    return null
  }

  const scopedProfileData =
    profileQuery.data?.institute.id === institute.id &&
    profileQuery.data?.profile.id === student.id
      ? profileQuery.data
      : undefined
  const scopedIdCardData =
    idCardQuery.data?.institute.id === institute.id &&
    idCardQuery.data?.student.id === student.id
      ? idCardQuery.data
      : undefined

  return (
    <div className="space-y-4 sm:space-y-5">
      <ProfileHeaderCard
        key={`header-${institute.id}`}
        student={student}
        institute={institute}
        profile={scopedProfileData?.profile ?? null}
        account={account}
        enrollmentCount={enrollments.length}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
        {/* Primary column: Digital ID Card, Academic & Personal Info */}
        <div className="space-y-4 lg:col-span-7">
          <DigitalIdCardSection
            key={`id-card-${institute.id}`}
            student={student}
            institute={institute}
            enrollments={enrollments}
            data={scopedIdCardData}
            isLoading={idCardQuery.isLoading}
            isFetching={idCardQuery.isFetching}
            isError={idCardQuery.isError}
            error={idCardQuery.error}
            onRetry={() => void idCardQuery.refetch()}
          />

          <AcademicInfoCard
            key={`academic-${institute.id}`}
            institute={institute}
            enrollments={enrollments}
            branches={scopedProfileData?.branches ?? []}
          />

          <PersonalDetailsCard
            key={`personal-${institute.id}`}
            student={student}
            institute={institute}
            account={account}
            data={scopedProfileData}
            isLoading={profileQuery.isLoading}
            isFetching={profileQuery.isFetching}
            isError={profileQuery.isError}
            error={profileQuery.error}
            onRetry={() => void profileQuery.refetch()}
          />
        </div>

        {/* Secondary column: Fees link (if enabled), Account Security, Sessions & Preferences */}
        <div className="space-y-4 lg:col-span-5">
          {feesEnabled ? (
            <Link
              href="/fees"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-[0_2px_10px_rgba(15,23,42,0.035)] transition-colors outline-none hover:border-primary/35 focus-visible:ring-2 focus-visible:ring-ring dark:shadow-none"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground"
                  aria-hidden="true"
                >
                  <WalletIcon className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                    Fees, Installments &amp; Receipts
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    View balances, schedules, payments, and receipts
                  </p>
                </div>
              </div>
              <ArrowRightIcon
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </Link>
          ) : null}

          <ChangePasswordCard />

          <ActiveSessionsCard
            currentSessionId={session?.id ?? null}
            timeZone={institute.timezone}
          />

          <AccountPreferencesCard
            canSwitchInstitute={eligibleMemberships.length > 1}
            isLoggingOut={logoutMutation.isPending}
            onSwitchInstitute={handleSwitchInstitute}
            onLogout={() => void handleLogout()}
          />
        </div>
      </div>
    </div>
  )
}
