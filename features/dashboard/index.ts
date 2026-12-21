export { StudentDashboardView } from "@/features/dashboard/components/student-dashboard-view"

export { dashboardQueryKeys } from "@/features/dashboard/query-keys"

export {
  useDashboardPracticeTests,
  useDashboardPracticeProgress,
  useDashboardNotifications,
} from "@/features/dashboard/hooks/use-dashboard-data"

export type {
  PracticeTestItem,
  PracticeRecentAttempt,
  PracticeProgressSummary,
  StudentNotification,
  DashboardPracticeTestsResult,
  DashboardNotificationsResult,
} from "@/features/dashboard/types"
