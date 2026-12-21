export { StudentDashboardView } from "@/features/dashboard/components/student-dashboard-view"

export { dashboardQueryKeys } from "@/features/dashboard/query-keys"

export {
  useStudentDashboard,
  useDashboardPracticeTests,
  useDashboardPracticeProgress,
  useDashboardNotifications,
  useDashboardNotificationUnreadCount,
} from "@/features/dashboard/hooks/use-dashboard-data"

export type {
  StudentDashboard,
  DashboardEnrollment,
  DashboardLecture,
  AttendanceMetric,
  AttendanceGroup,
  AttendanceSummary,
  DashboardAttendance,
  DashboardPendingAssignment,
  DashboardUpcomingExam,
  DashboardRecentResult,
  DashboardAcademic,
  DashboardInstallment,
  StudentFeeSummary,
  DashboardFinances,
  DashboardNotifications,
  PracticeTestItem,
  PracticeRecentAttempt,
  PracticeProgressSummary,
  StudentNotification,
  StudentNotificationUnreadCount,
  DashboardPracticeTestsResult,
  DashboardNotificationsResult,
} from "@/features/dashboard/types"
