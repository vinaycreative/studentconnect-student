"use client"

import { DashboardKpiStrip } from "@/features/dashboard/components/dashboard-kpi-strip"
import { FeeOverviewCard } from "@/features/dashboard/components/fee-overview-card"
import { QuickActionsCard } from "@/features/dashboard/components/quick-actions-card"
import { RecentUpdatesCard } from "@/features/dashboard/components/recent-updates-card"
import { DashboardSectionError } from "@/features/dashboard/components/section-state"
import { TodaysScheduleCard } from "@/features/dashboard/components/todays-schedule-card"
import { UpcomingActivitiesCard } from "@/features/dashboard/components/upcoming-activities-card"
import { WelcomeOverview } from "@/features/dashboard/components/welcome-overview"
import {
  useDashboardPracticeProgress,
  useDashboardPracticeTests,
  useStudentDashboard,
} from "@/features/dashboard/hooks/use-dashboard-data"
import type { DashboardEnrollment } from "@/features/dashboard/types"
import { mapDashboardSectionError } from "@/features/dashboard/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"

export function StudentDashboardView() {
  const {
    activeInstituteId,
    isTransitioning,
    institute,
    student,
    enrollments: contextEnrollments,
    hasEntitlement,
  } = useActiveInstituteContext()

  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const contextAcademicEnabled = hasEntitlement("academic.enabled")
  const contextFeesEnabled = hasEntitlement("fees.enabled")

  const dashboardQuery = useStudentDashboard(activeInstituteId, canQuery)
  const dashboard = dashboardQuery.data

  // Prefer backend-provided module availability once dashboard responds.
  const academicEnabled =
    contextAcademicEnabled && (dashboard ? dashboard.academic.enabled : true)
  const feesEnabled =
    contextFeesEnabled && (dashboard ? dashboard.finances.enabled : true)

  const practiceTestsQuery = useDashboardPracticeTests(
    activeInstituteId,
    canQuery && academicEnabled
  )
  const practiceProgressQuery = useDashboardPracticeProgress(
    activeInstituteId,
    canQuery && academicEnabled
  )

  if (!institute || !student) {
    return null
  }

  const effectiveTimeZone = dashboard?.institute.timezone ?? institute.timezone
  const effectiveInstituteName = dashboard?.institute.name ?? institute.name
  const fallbackFullName = [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ")
  const displayName = dashboard?.student.name ?? fallbackFullName
  const displayFirstName =
    displayName.trim().split(/\s+/)[0] || student.first_name

  const effectiveEnrollments: DashboardEnrollment[] =
    dashboard?.enrollments ?? contextEnrollments

  const academicData =
    dashboard?.academic.enabled === true ? dashboard.academic : undefined
  const financeSummary =
    dashboard?.finances.enabled === true ? dashboard.finances.summary : undefined

  const dashboardError = dashboardQuery.isError
    ? mapDashboardSectionError(dashboardQuery.error)
    : null

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Welcome & Academic Overview */}
      <WelcomeOverview
        student={{
          name: displayName,
          firstName: displayFirstName,
          studentCode: dashboard?.student.student_code ?? student.student_code,
          photoUrl: dashboard?.student.photo_url ?? student.photo_url,
        }}
        institute={{
          name: effectiveInstituteName,
          timezone: effectiveTimeZone,
        }}
        enrollments={effectiveEnrollments}
      />

      {/* 2. Compact KPI Snapshot Strip */}
      <DashboardKpiStrip
        enrollments={effectiveEnrollments}
        academicEnabled={academicEnabled}
        attendance={{
          data: academicData?.attendance ?? null,
          isLoading: dashboardQuery.isLoading,
          isError: dashboardQuery.isError,
        }}
        practiceProgress={{
          data: practiceProgressQuery.data,
          isLoading: practiceProgressQuery.isLoading,
          isError: practiceProgressQuery.isError,
          error: practiceProgressQuery.error,
          isFetching: practiceProgressQuery.isFetching,
          refetch: () => void practiceProgressQuery.refetch(),
        }}
      />

      {dashboardError ? (
        <DashboardSectionError
          title={dashboardError.title}
          message={dashboardError.message}
          retryable={dashboardError.retryable}
          onRetry={() => void dashboardQuery.refetch()}
          isRetrying={dashboardQuery.isFetching}
        />
      ) : null}

      {/* 3. Main responsive grid (collapses cleanly when academic or finance modules are disabled) */}
      {academicEnabled ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
          <div className="space-y-4 lg:col-span-7 xl:col-span-8">
            {!dashboardError ? (
              <TodaysScheduleCard
                timeZone={effectiveTimeZone}
                isLoading={dashboardQuery.isLoading}
                schedule={academicData?.schedule}
              />
            ) : null}

            <UpcomingActivitiesCard
              timeZone={effectiveTimeZone}
              dashboardLoading={dashboardQuery.isLoading}
              dashboardError={Boolean(dashboardError)}
              pendingAssignments={academicData?.assignments.pending ?? []}
              upcomingExams={academicData?.examinations.upcoming ?? []}
              recentResults={academicData?.examinations.recent_results ?? []}
              practiceTests={{
                data: practiceTestsQuery.data,
                isLoading: practiceTestsQuery.isLoading,
                isError: practiceTestsQuery.isError,
                error: practiceTestsQuery.error,
                isFetching: practiceTestsQuery.isFetching,
                refetch: () => void practiceTestsQuery.refetch(),
              }}
            />
          </div>

          <div className="space-y-4 lg:col-span-5 xl:col-span-4">
            {feesEnabled && !dashboardError ? (
              <FeeOverviewCard
                timeZone={effectiveTimeZone}
                isLoading={dashboardQuery.isLoading}
                summary={financeSummary}
                enrollments={effectiveEnrollments}
              />
            ) : null}

            {!dashboardError ? (
              <RecentUpdatesCard
                timeZone={effectiveTimeZone}
                instituteName={effectiveInstituteName}
                notifications={{
                  data: dashboard?.notifications,
                  isLoading: dashboardQuery.isLoading,
                  isError: dashboardQuery.isError,
                  error: dashboardQuery.error,
                  isFetching: dashboardQuery.isFetching,
                  refetch: () => void dashboardQuery.refetch(),
                }}
              />
            ) : null}

            <QuickActionsCard hasEntitlement={hasEntitlement} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
          {feesEnabled && !dashboardError ? (
            <div className="lg:col-span-5">
              <FeeOverviewCard
                timeZone={effectiveTimeZone}
                isLoading={dashboardQuery.isLoading}
                summary={financeSummary}
                enrollments={effectiveEnrollments}
              />
            </div>
          ) : null}

          {!dashboardError ? (
            <div className={feesEnabled ? "lg:col-span-7" : "lg:col-span-8"}>
              <RecentUpdatesCard
                timeZone={effectiveTimeZone}
                instituteName={effectiveInstituteName}
                notifications={{
                  data: dashboard?.notifications,
                  isLoading: dashboardQuery.isLoading,
                  isError: dashboardQuery.isError,
                  error: dashboardQuery.error,
                  isFetching: dashboardQuery.isFetching,
                  refetch: () => void dashboardQuery.refetch(),
                }}
              />
            </div>
          ) : null}

          <div className={feesEnabled || dashboardError ? "lg:col-span-12" : "lg:col-span-4"}>
            <QuickActionsCard hasEntitlement={hasEntitlement} />
          </div>
        </div>
      )}
    </div>
  )
}
