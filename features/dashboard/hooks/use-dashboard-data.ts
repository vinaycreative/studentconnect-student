"use client"

import { useQuery } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getDashboardNotifications,
  getDashboardNotificationUnreadCount,
  getDashboardPracticeProgress,
  getDashboardPracticeTests,
  getStudentDashboard,
} from "@/features/dashboard/api"
import { dashboardQueryKeys } from "@/features/dashboard/query-keys"

export function useStudentDashboard(
  instituteId: string | null,
  enabled: boolean
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? dashboardQueryKeys.aggregate(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "dashboard",
          "aggregate",
        ],
    queryFn: ({ signal }) => getStudentDashboard(instituteId!, signal),
    enabled: enabled && isAuthenticated && Boolean(instituteId),
    staleTime: 60_000,
    retry: 1,
  })
}

export function useDashboardPracticeTests(
  instituteId: string | null,
  enabled: boolean
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? dashboardQueryKeys.practiceTests(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "dashboard",
          "practice-tests",
        ],
    queryFn: ({ signal }) => getDashboardPracticeTests(instituteId!, signal),
    enabled: enabled && isAuthenticated && Boolean(instituteId),
    staleTime: 60_000,
    retry: 1,
  })
}

export function useDashboardPracticeProgress(
  instituteId: string | null,
  enabled: boolean
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? dashboardQueryKeys.practiceProgress(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "dashboard",
          "practice-progress",
        ],
    queryFn: ({ signal }) => getDashboardPracticeProgress(instituteId!, signal),
    enabled: enabled && isAuthenticated && Boolean(instituteId),
    staleTime: 60_000,
    retry: 1,
  })
}

export function useDashboardNotifications(
  instituteId: string | null,
  enabled: boolean
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? dashboardQueryKeys.notifications(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "dashboard",
          "notifications",
        ],
    queryFn: ({ signal }) => getDashboardNotifications(instituteId!, signal),
    enabled: enabled && isAuthenticated && Boolean(instituteId),
    staleTime: 60_000,
    retry: 1,
  })
}

export function useDashboardNotificationUnreadCount(
  instituteId: string | null,
  enabled: boolean
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? dashboardQueryKeys.notificationUnreadCount(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "dashboard",
          "notifications",
          "unread-count",
        ],
    queryFn: ({ signal }) =>
      getDashboardNotificationUnreadCount(instituteId!, signal),
    enabled: enabled && isAuthenticated && Boolean(instituteId),
    staleTime: 60_000,
    retry: 1,
  })
}
