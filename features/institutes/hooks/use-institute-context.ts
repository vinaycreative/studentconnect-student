"use client"

import { useCallback, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getStudentInstituteContext,
  getStudentInstitutes,
} from "@/features/institutes/api"
import {
  applyInstituteBranding,
  resetInstituteBranding,
} from "@/features/institutes/branding"
import {
  clearInstituteSelection,
  selectInstitute,
} from "@/features/institutes/context-manager"
import { studentQueryKeys } from "@/features/institutes/query-keys"
import { getInstituteAccessState } from "@/features/institutes/access"
import { useInstituteStore } from "@/features/institutes/store"
import type { InstituteFeatureKey } from "@/features/institutes/types"

export function useStudentMemberships(enabled = true) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: studentQueryKeys.institutes(authId),
    queryFn: getStudentInstitutes,
    enabled: enabled && isAuthenticated,
    staleTime: 60_000,
    retry: 1,
  })
}

export function useStudentInstituteContext(instituteId?: string | null) {
  const { isAuthenticated, authId } = useStudentAuth()
  const activeInstituteId = useInstituteStore(
    (state) => state.activeInstituteId
  )
  const resolvedId = instituteId ?? activeInstituteId

  return useQuery({
    queryKey: resolvedId
      ? studentQueryKeys.instituteContext(authId, resolvedId)
      : ["student", "institute-scoped", authId ?? "anonymous", "none", "context"],
    queryFn: ({ signal }) => getStudentInstituteContext(resolvedId!, signal),
    enabled: isAuthenticated && Boolean(resolvedId),
    staleTime: 60_000,
    retry: false,
  })
}

export function useActiveInstituteContext() {
  const activeInstituteId = useInstituteStore(
    (state) => state.activeInstituteId
  )
  const isTransitioning = useInstituteStore((state) => state.isTransitioning)
  const contextQuery = useStudentInstituteContext(activeInstituteId)
  const context = contextQuery.data ?? null

  useEffect(() => {
    if (context?.institute.branding) {
      applyInstituteBranding(context.institute.branding)
    }
    return () => {
      // Do not clear on quick internal route transitions; cleared explicitly on switch/logout/unmount of portal shell
    }
  }, [context?.institute.branding])

  const hasEntitlement = useCallback(
    (featureKey: InstituteFeatureKey): boolean => {
      if (!context) {
        return false
      }
      return context.entitlements.some(
        (item) => item.feature_key === featureKey && item.is_enabled
      )
    },
    [context]
  )

  const getEntitlement = useCallback(
    (featureKey: InstituteFeatureKey) => {
      return (
        context?.entitlements.find((item) => item.feature_key === featureKey) ??
        null
      )
    },
    [context]
  )

  const accessState = getInstituteAccessState({
    context,
    activeInstituteId,
    isTransitioning,
    isLoading: contextQuery.isLoading,
    isError: contextQuery.isError,
    error: contextQuery.error,
  })

  return {
    activeInstituteId,
    isTransitioning,
    context,
    institute: context?.institute ?? null,
    student: context?.student ?? null,
    enrollments: context?.enrollments ?? [],
    entitlements: context?.entitlements ?? [],
    branding: context?.institute.branding ?? null,
    isLoading: contextQuery.isLoading,
    isFetching: contextQuery.isFetching,
    isError: contextQuery.isError,
    error: contextQuery.error,
    refetch: contextQuery.refetch,
    hasEntitlement,
    getEntitlement,
    accessMode: accessState.accessMode,
    restrictionReason: accessState.restrictionReason,
    canRead: accessState.canRead,
    isWritable: accessState.isWritable,
    isAccessDenied: accessState.isAccessDenied,
    isAccessLoading: accessState.isAccessLoading,
    isAccessUnresolved: accessState.isAccessUnresolved,
    selectInstitute,
    clearInstituteSelection,
    resetInstituteBranding,
  }
}
