import { http } from "@/lib/http"
import {
  practiceProgressResponseSchema,
  practiceTestsResponseSchema,
  studentNotificationsResponseSchema,
} from "@/features/dashboard/schema"
import type {
  DashboardNotificationsResult,
  DashboardPracticeTestsResult,
  PracticeProgressSummary,
} from "@/features/dashboard/types"
import {
  DASHBOARD_NOTIFICATIONS_FETCH_LIMIT,
  DASHBOARD_PRACTICE_LIMIT,
  filterAndScopeNotifications,
} from "@/features/dashboard/utils"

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

/**
 * Fetches recent notifications and enforces client-side active institute scoping
 * and expiry filtering because the current backend route is cross-institute and
 * does not filter `expires_at`.
 */
export async function getDashboardNotifications(
  instituteId: string,
  signal?: AbortSignal
): Promise<DashboardNotificationsResult> {
  const response = await http.get("/student/notifications", {
    params: {
      limit: DASHBOARD_NOTIFICATIONS_FETCH_LIMIT,
      offset: 0,
      unread_only: "false",
    },
    instituteScoped: true,
    instituteId,
    signal,
  })

  const parsed = studentNotificationsResponseSchema.parse(response.data)
  const rawItems = parsed.data.notifications
  const { items, wasFiltered } = filterAndScopeNotifications(
    rawItems,
    instituteId
  )

  return {
    items,
    totalAcrossInstitutes: parsed.pagination?.total ?? rawItems.length,
    fetchedCount: rawItems.length,
    wasFiltered,
  }
}
