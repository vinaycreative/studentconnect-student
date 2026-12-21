"use client"

import { DashboardKpiStrip } from "@/features/dashboard/components/dashboard-kpi-strip"
import { FeeOverviewCard } from "@/features/dashboard/components/fee-overview-card"
import { QuickActionsCard } from "@/features/dashboard/components/quick-actions-card"
import { RecentUpdatesCard } from "@/features/dashboard/components/recent-updates-card"
import { TodaysScheduleCard } from "@/features/dashboard/components/todays-schedule-card"
import { UpcomingActivitiesCard } from "@/features/dashboard/components/upcoming-activities-card"
import { WelcomeOverview } from "@/features/dashboard/components/welcome-overview"
import {
  useDashboardNotifications,
  useDashboardPracticeProgress,
  useDashboardPracticeTests,
} from "@/features/dashboard/hooks/use-dashboard-data"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"

export function StudentDashboardView() {
  const {
    activeInstituteId,
    isTransitioning,
    institute,
    student,
    enrollments,
    hasEntitlement,
  } = useActiveInstituteContext()

  const academicEnabled = hasEntitlement("academic.enabled")
  const feesEnabled = hasEntitlement("fees.enabled")
  const canQuery = Boolean(activeInstituteId) && !isTransitioning

  const practiceTestsQuery = useDashboardPracticeTests(
    activeInstituteId,
    canQuery && academicEnabled
  )
  const practiceProgressQuery = useDashboardPracticeProgress(
    activeInstituteId,
    canQuery && academicEnabled
  )
  const notificationsQuery = useDashboardNotifications(
    activeInstituteId,
    canQuery
  )

  if (!institute || !student) {
    return null
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Welcome & Academic Overview (context-backed, zero extra request) */}
      <WelcomeOverview
        student={student}
        institute={institute}
        enrollments={enrollments}
      />

      {/* 2. Compact KPI Snapshot Strip (2x2 mobile, 4-col desktop) */}
      <DashboardKpiStrip
        enrollments={enrollments}
        academicEnabled={academicEnabled}
        practiceProgress={{
          data: practiceProgressQuery.data,
          isLoading: practiceProgressQuery.isLoading,
          isError: practiceProgressQuery.isError,
          error: practiceProgressQuery.error,
          isFetching: practiceProgressQuery.isFetching,
          refetch: () => void practiceProgressQuery.refetch(),
        }}
      />

      {/* 3. Main responsive grid: prioritize Today's Schedule & Upcoming Activities */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <TodaysScheduleCard
            timeZone={institute.timezone}
            academicEnabled={academicEnabled}
          />

          <UpcomingActivitiesCard
            timeZone={institute.timezone}
            academicEnabled={academicEnabled}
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
          <FeeOverviewCard
            feesEnabled={feesEnabled}
            enrollments={enrollments}
          />

          <RecentUpdatesCard
            timeZone={institute.timezone}
            instituteName={institute.name}
            notifications={{
              data: notificationsQuery.data,
              isLoading: notificationsQuery.isLoading,
              isError: notificationsQuery.isError,
              error: notificationsQuery.error,
              isFetching: notificationsQuery.isFetching,
              refetch: () => void notificationsQuery.refetch(),
            }}
          />

          <QuickActionsCard hasEntitlement={hasEntitlement} />
        </div>
      </div>
    </div>
  )
}
