import { http } from "@/lib/http"
import {
  practiceProgressResponseSchema,
  practiceTestsResponseSchema,
  studentDashboardResponseSchema,
  studentNotificationsResponseSchema,
  studentNotificationUnreadCountResponseSchema,
} from "@/features/dashboard/schema"
import type {
  DashboardNotificationsResult,
  DashboardPracticeTestsResult,
  PracticeProgressSummary,
  StudentDashboard,
  StudentNotificationUnreadCount,
} from "@/features/dashboard/types"
import {
  DASHBOARD_NOTIFICATIONS_DISPLAY_LIMIT,
  DASHBOARD_PRACTICE_LIMIT,
} from "@/features/dashboard/utils"

export async function getStudentDashboard(
  instituteId: string,
  signal?: AbortSignal
): Promise<StudentDashboard> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/dashboard`,
    {
      instituteId,
      signal,
    }
  )

  return studentDashboardResponseSchema.parse(response.data).data
}

export async function getDashboardPracticeTests(
  instituteId: string,
  signal?: AbortSignal
): Promise<DashboardPracticeTestsResult> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-tests`,
    {
      params: {
        limit: DASHBOARD_PRACTICE_LIMIT,
        offset: 0,
      },
      instituteId,
      signal,
    }
  )

  const parsed = practiceTestsResponseSchema.parse(response.data)
  return {
    items: parsed.data.practice_tests,
    total: parsed.pagination?.total ?? parsed.data.practice_tests.length,
  }
}

export async function getDashboardPracticeProgress(
  instituteId: string,
  signal?: AbortSignal
): Promise<PracticeProgressSummary> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-progress`,
    {
      instituteId,
      signal,
    }
  )

  return practiceProgressResponseSchema.parse(response.data).data
}

export async function getDashboardNotifications(
  instituteId: string,
  signal?: AbortSignal
): Promise<DashboardNotificationsResult> {
  const response = await http.get("/student/notifications", {
    params: {
      institute_id: instituteId,
      read_status: "all",
      limit: DASHBOARD_NOTIFICATIONS_DISPLAY_LIMIT,
      offset: 0,
    },
    instituteScoped: true,
    instituteId,
    signal,
  })

  const parsed = studentNotificationsResponseSchema.parse(response.data)
  const items = parsed.data.notifications

  return {
    items,
    total: parsed.pagination?.total ?? items.length,
    limit: parsed.pagination?.limit ?? DASHBOARD_NOTIFICATIONS_DISPLAY_LIMIT,
    offset: parsed.pagination?.offset ?? 0,
  }
}

export async function getDashboardNotificationUnreadCount(
  instituteId: string,
  signal?: AbortSignal
): Promise<StudentNotificationUnreadCount> {
  const response = await http.get("/student/notifications/unread-count", {
    params: {
      institute_id: instituteId,
    },
    instituteScoped: true,
    instituteId,
    signal,
  })

  return studentNotificationUnreadCountResponseSchema.parse(response.data).data
}
