"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import { dashboardQueryKeys } from "@/features/dashboard/query-keys"
import {
  getStudentAssignmentDetail,
  getStudentAssignments,
  getStudentAssignmentSubmissionDetail,
  getStudentAssignmentSubmissions,
  submitAssignment,
} from "@/features/assignments/api"
import { assignmentsQueryKeys } from "@/features/assignments/query-keys"
import { normalizeHttpError } from "@/lib/http"
import { assertInstituteWritable } from "@/features/institutes/access"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import type { AssignmentSubmitRequestBody } from "@/features/assignments/schema"
import type { AssignmentFilterParams } from "@/features/assignments/types"

const ASSIGNMENTS_STALE_TIME = 30_000

export function useStudentAssignments(
  instituteId: string | null | undefined,
  filters?: AssignmentFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? assignmentsQueryKeys.list(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "assignments",
          "list",
        ],
    queryFn: ({ signal }) =>
      getStudentAssignments(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: ASSIGNMENTS_STALE_TIME,
    retry: 1,
  })
}

export function useStudentAssignmentDetail(
  instituteId: string | null | undefined,
  assignmentId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && assignmentId
        ? assignmentsQueryKeys.detail(authId, instituteId, assignmentId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "assignments",
            "detail",
            assignmentId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getStudentAssignmentDetail(instituteId!, assignmentId!, signal),
    enabled:
      isAuthenticated &&
      Boolean(instituteId) &&
      Boolean(assignmentId) &&
      enabled,
    staleTime: ASSIGNMENTS_STALE_TIME,
    retry: false,
  })
}

export function useStudentAssignmentSubmissions(
  instituteId: string | null | undefined,
  assignmentId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && assignmentId
        ? assignmentsQueryKeys.submissions(authId, instituteId, assignmentId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "assignments",
            "detail",
            assignmentId ?? "none",
            "submissions",
          ],
    queryFn: ({ signal }) =>
      getStudentAssignmentSubmissions(instituteId!, assignmentId!, signal),
    enabled:
      isAuthenticated &&
      Boolean(instituteId) &&
      Boolean(assignmentId) &&
      enabled,
    staleTime: ASSIGNMENTS_STALE_TIME,
    retry: 1,
  })
}

export function useStudentAssignmentSubmissionDetail(
  instituteId: string | null | undefined,
  assignmentId: string | null | undefined,
  submissionId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && assignmentId && submissionId
        ? assignmentsQueryKeys.submissionDetail(
            authId,
            instituteId,
            assignmentId,
            submissionId
          )
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "assignments",
            "detail",
            assignmentId ?? "none",
            "submissions",
            submissionId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getStudentAssignmentSubmissionDetail(
        instituteId!,
        assignmentId!,
        submissionId!,
        signal
      ),
    enabled:
      isAuthenticated &&
      Boolean(instituteId) &&
      Boolean(assignmentId) &&
      Boolean(submissionId) &&
      enabled,
    staleTime: ASSIGNMENTS_STALE_TIME,
    retry: false,
  })
}

export function useSubmitAssignmentMutation(
  instituteId: string | null | undefined,
  assignmentId: string
) {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()
  const { context, activeInstituteId, isTransitioning, refetch } =
    useActiveInstituteContext()

  return useMutation({
    mutationFn: (body: AssignmentSubmitRequestBody) => {
      assertInstituteWritable(context, activeInstituteId, isTransitioning)
      if (!instituteId) {
        return Promise.reject(new Error("Active institute is required."))
      }
      if (instituteId !== activeInstituteId) {
        return Promise.reject(new Error("Active institute changed. Please try again."))
      }
      return submitAssignment(instituteId, assignmentId, body)
    },
    onSuccess: async () => {
      if (!instituteId) {
        return
      }
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: assignmentsQueryKeys.root(authId, instituteId),
        }),
        queryClient.invalidateQueries({
          queryKey: dashboardQueryKeys.root(authId, instituteId),
        }),
        // Keep academic performance queries fresh if mounted elsewhere in future modules
        queryClient.invalidateQueries({
          queryKey: [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId,
            "performance",
          ],
        }),
      ])
    },
    onError: (error) => {
      if (normalizeHttpError(error).code === "SUBSCRIPTION_READ_ONLY") {
        void refetch()
      }
    },
  })
}
