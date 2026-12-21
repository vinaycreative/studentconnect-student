import type { z } from "zod"

import type {
  attendanceGroupSchema,
  attendanceMetricSchema,
  attendanceSummarySchema,
  dashboardAcademicSchema,
  dashboardAttendanceSchema,
  dashboardEnrollmentSchema,
  dashboardFinancesSchema,
  dashboardInstallmentSchema,
  dashboardLectureSchema,
  dashboardNotificationsSchema,
  dashboardPendingAssignmentSchema,
  dashboardRecentResultSchema,
  dashboardUpcomingExamSchema,
  practiceProgressSchema,
  practiceRecentAttemptSchema,
  practiceTestItemSchema,
  studentDashboardSchema,
  studentFeeSummarySchema,
  studentNotificationSchema,
  studentNotificationUnreadCountResponseSchema,
} from "@/features/dashboard/schema"

export type DashboardEnrollment = z.infer<typeof dashboardEnrollmentSchema>
export type DashboardLecture = z.infer<typeof dashboardLectureSchema>
export type AttendanceMetric = z.infer<typeof attendanceMetricSchema>
export type AttendanceGroup = z.infer<typeof attendanceGroupSchema>
export type AttendanceSummary = z.infer<typeof attendanceSummarySchema>
export type DashboardAttendance = z.infer<typeof dashboardAttendanceSchema>
export type DashboardPendingAssignment = z.infer<
  typeof dashboardPendingAssignmentSchema
>
export type DashboardUpcomingExam = z.infer<typeof dashboardUpcomingExamSchema>
export type DashboardRecentResult = z.infer<typeof dashboardRecentResultSchema>
export type DashboardAcademic = z.infer<typeof dashboardAcademicSchema>
export type DashboardInstallment = z.infer<typeof dashboardInstallmentSchema>
export type StudentFeeSummary = z.infer<typeof studentFeeSummarySchema>
export type DashboardFinances = z.infer<typeof dashboardFinancesSchema>
export type DashboardNotifications = z.infer<
  typeof dashboardNotificationsSchema
>
export type StudentDashboard = z.infer<typeof studentDashboardSchema>

export type PracticeTestItem = z.infer<typeof practiceTestItemSchema>
export type PracticeRecentAttempt = z.infer<typeof practiceRecentAttemptSchema>
export type PracticeProgressSummary = z.infer<typeof practiceProgressSchema>
export type StudentNotification = z.infer<typeof studentNotificationSchema>
export type StudentNotificationUnreadCount = z.infer<
  typeof studentNotificationUnreadCountResponseSchema
>["data"]

export type DashboardPracticeTestsResult = {
  items: PracticeTestItem[]
  total: number
}

export type DashboardNotificationsResult = {
  items: StudentNotification[]
  total: number
  limit: number
  offset: number
}
