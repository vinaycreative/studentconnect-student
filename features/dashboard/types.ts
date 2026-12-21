import type { z } from "zod"

import type {
  practiceProgressSchema,
  practiceRecentAttemptSchema,
  practiceTestItemSchema,
  studentNotificationSchema,
} from "@/features/dashboard/schema"

export type PracticeTestItem = z.infer<typeof practiceTestItemSchema>
export type PracticeRecentAttempt = z.infer<typeof practiceRecentAttemptSchema>
export type PracticeProgressSummary = z.infer<typeof practiceProgressSchema>
export type StudentNotification = z.infer<typeof studentNotificationSchema>

export type DashboardPracticeTestsResult = {
  items: PracticeTestItem[]
  total: number
}

export type DashboardNotificationsResult = {
  items: StudentNotification[]
  totalAcrossInstitutes: number
  fetchedCount: number
  wasFiltered: boolean
}
